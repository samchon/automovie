import type {
  IAutoMovieRig,
  IAutoMovieRigJoint,
  IAutoMovieRigLink,
  IAutoMovieStagedCurve,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import { AutoMoviePhysicsClearanceReading } from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { provePlaced } from "../clearance-measuring/provePlaced";
import { playStated } from "../test/playStated";
import type { IAskedPair } from "./IAskedPair";
import type { ISolidUnit } from "./ISolidUnit";
import { placeUnits } from "./placeUnits";

const still = { x: 0, y: 0, z: 0, w: 1 };

function box(id: string, half: { readonly x: number; readonly y: number; readonly z: number }, centre = { x: 0, y: 0, z: 0 }): IAutoMovieRigLink["solids"][number] {
  return { kind: "box", id, material: "steel", halfExtents: half, transform: { position: centre, rotation: still } };
}

/** A post, and an arm of 1.6 m that a joint swings around the vertical. */
function rigOf(id: string, arm: boolean): IAutoMovieRig {
  const links: IAutoMovieRigLink[] = [{ id: "root", mass: null, solids: [box("root-box", { x: 0.08, y: 0.08, z: 0.08 }), box("cap", { x: 0.04, y: 0.04, z: 0.04 }, { x: 0, y: 0.12, z: 0 })] }];
  if (!arm) return { type: "rig", id, materials: [{ id: "steel" }], sites: [], links };
  return {
    type: "rig", id, materials: [{ id: "steel" }], sites: [],
    links: [...links, { id: "arm", mass: null, solids: [box("tip", { x: 0.15, y: 0.05, z: 0.05 }, { x: 1.6, y: 0, z: 0 })] }],
    joints: [{
      id: "shoulder", parent: "root", child: "arm", frame: { position: { x: 0, y: 0.2, z: 0 }, rotation: still },
      motion: { type: "axes", axes: [{ id: "yaw", motion: "turn", direction: { x: 0, y: 1, z: 0 }, rest: 0, range: { least: -180, most: 180 } }] },
    }],
  };
}

/** A boom that swings around the vertical, and a hand on it that pitches and slides out. */
const CRANE: IAutoMovieRig = {
  type: "rig", id: "crane", materials: [{ id: "steel" }], sites: [],
  links: [
    { id: "root", mass: null, solids: [box("foot", { x: 0.1, y: 0.1, z: 0.1 })] },
    { id: "boom", mass: null, solids: [box("beam", { x: 0.35, y: 0.04, z: 0.04 }, { x: 0.4, y: 0, z: 0 })] },
    { id: "hand", mass: null, solids: [box("palm", { x: 0.1, y: 0.05, z: 0.05 }, { x: 0.1, y: 0, z: 0 })] },
  ],
  joints: [
    {
      id: "shoulder", parent: "root", child: "boom", frame: { position: { x: 0, y: 0.2, z: 0 }, rotation: still },
      motion: { type: "axes", axes: [{ id: "yaw", motion: "turn", direction: { x: 0, y: 1, z: 0 }, rest: 0, range: { least: -180, most: 180 } }] },
    },
    {
      id: "wrist", parent: "boom", child: "hand", frame: { position: { x: 0.8, y: 0, z: 0 }, rotation: still },
      motion: {
        type: "axes",
        axes: [
          { id: "pitch", motion: "turn", direction: { x: 0, y: 0, z: 1 }, rest: 0, range: { least: -180, most: 180 } },
          { id: "extend", motion: "slide", direction: { x: 1, y: 0, z: 0 }, rest: 0, range: { least: -1, most: 1 } },
        ],
      },
    },
  ],
};

/** One unit for each solid of a body's link. */
function unitsOf(motion: IAutoMovieStagedMotion): readonly ISolidUnit[] {
  return motion.bodies.flatMap(({ rig }, body) =>
    rig.links.flatMap(({ id }, link) =>
      rig.rig.links.find((one) => one.id === id)!.solids.map((solid, number) => ({ body, link, numbers: [number], solids: [solid] }))));
}

/** Give the only joint of a body another curve. */
function withCurve(motion: IAutoMovieStagedMotion, curve: IAutoMovieStagedCurve): IAutoMovieStagedMotion {
  const at: number = motion.bodies[0]!.coordinates[0]!;
  return { ...motion, curves: motion.curves.map((one, index) => (index === at ? curve : one)) };
}

const armed = (yaw: readonly number[], end: number, post: readonly [number, number, number] = [8, 0.2, 0]) => playStated({
  end, statements: [],
  bodies: [
    { id: "machine", rig: rigOf("machine", true), place: [0, 0, [0, 1]], values: { shoulder: yaw } },
    { id: "post", rig: rigOf("post", false), place: post },
  ],
}).motion;

describe("placeUnits", (): void => {
  test("each unit rides on its own link and has no movement against it", (): void => {
    const motion = armed([-20, 40], 1);
    const units = unitsOf(motion);
    const { bodies, bend, missing, place, slots, vary } = placeUnits(motion, units, motion.interval);
    assert.deepEqual(missing, units.map(() => null));
    const count: number = bodies.links.length;
    const [places, moves, rates] = [new Float64Array(7 * count), new Float64Array(3 * count), new Float64Array(4 * count)];
    place(0.25, "right", places);
    vary(Float64Array.of(0), Float64Array.of(1), moves);
    bend(0, 1, rates);
    for (const [unit, slot] of slots.entries()) {
      const { parent, solids } = bodies.links[slot]!;
      assert.deepEqual(solids, units[unit]!.solids);
      assert.deepEqual(places.slice(7 * slot, 7 * slot + 7), places.slice(7 * parent, 7 * parent + 7));
      assert.ok(moves.subarray(3 * slot, 3 * slot + 3).every((one) => one === 0));
      assert.ok(rates.subarray(4 * slot, 4 * slot + 4).every((one) => one === 0));
    }
    // The solids of one link share a carrier, those of the arm hang one joint further out.
    assert.equal(bodies.links[slots[0]!]!.parent, bodies.links[slots[1]!]!.parent);
    assert.notEqual(bodies.links[slots[1]!]!.parent, bodies.links[slots[2]!]!.parent);
  });

  test("a jump of a place parts the time, a jump of a rate alone only takes the bound of the bend away", (): void => {
    const motion = armed([0, 40], 1);
    const curveOf = (from: number, rate: number): IAutoMovieStagedCurve =>
      ({ kind: "scalar", width: 1, times: Float64Array.of(0, 0.5, 1), coefficients: Float64Array.of(0, 40, 0, 0, from, rate, 0, 0) });
    for (const [curve, jumps, breaks] of [
      [curveOf(90, 40), true, [0.5]],
      [curveOf(20, -40), true, []],
      [curveOf(20, 40), false, []],
    ] as const) {
      const played = withCurve(motion, curve);
      const placed = placeUnits(played, unitsOf(played), played.interval);
      assert.deepEqual([...placed.breaks], breaks);
      const rates = new Float64Array(4 * placed.bodies.links.length);
      placed.bend(0, 1, rates);
      assert.equal(rates.every((one) => one === Infinity), jumps);
      // A jump at an end of the span lies on the other side of it.
      for (const [from, to] of [[0, 0.5], [0.5, 1]] as const) {
        placed.bend(from, to, rates);
        assert.ok(rates.every((one) => one < Infinity));
      }
    }
  });

  test("a body without a known way leaves its units empty and says why", (): void => {
    const motion = armed([0, 40], 1);
    const lost: IAutoMovieStagedMotion = { ...motion, bodies: motion.bodies.map((body, index) => (index === 1 ? { ...body, placements: [] } : body)) };
    const units = unitsOf(motion);
    const { bodies, missing, slots } = placeUnits(lost, units, lost.interval);
    for (const [unit, { body }] of units.entries()) {
      assert.equal(missing[unit] === null, body === 0);
      assert.equal(bodies.links[slots[unit]!]!.solids.length, body === 0 ? 1 : 0);
    }
  });

  test("a swing that passes a post between two pictures is found, one that stays far is settled by its ends", (): void => {
    // At 960 degrees a second the tip stands before the post halfway, and 0.55 m beside it at both ends.
    const law: IAskedPair["law"] = { type: "clear", isFirstInside: false, gap: 0.05, slack: 0.001, statement: -1, away: true, yields: null };
    const ask = (motion: IAutoMovieStagedMotion) => {
      const units = unitsOf(motion);
      const placed = placeUnits(motion, units, motion.interval);
      let poses: number = 0;
      const [found] = provePlaced(
        { ...placed, place: (...at) => { ++poses; placed.place(...at); } },
        [{ a: units.findIndex(({ link }) => link === 1), b: units.findIndex(({ body }) => body === 1), law }],
        motion.interval,
        0.001,
      );
      return { found: found!, poses };
    };
    const { found } = ask(armed([-20, 960], 1 / 24, [1.6, 0.2, 0]));
    assert.deepEqual([found.breaches.length, found.open.length], [1, 0]);
    assert.ok(Math.abs(found.breaches[0]!.interval.start + found.breaches[0]!.interval.end - 1 / 24) <= 0.01);
    const far = ask(armed([0, 30], 2));
    assert.deepEqual([far.found.breaches.length, far.found.open.length, far.poses], [0, 0, 2]);
  });

  test("no pose of a load on a chain that turns and slides escapes its proof, here or a thousand kilometres away", (): void => {
    const law: IAskedPair["law"] = { type: "clear", isFirstInside: false, gap: 0.05, slack: 0.001, statement: -1, away: true, yields: null };
    const [end, time, steps] = [1, 0.001, 4000];
    const found = [0, 2 ** 20].map((x) => {
      const { motion } = playStated({
        end,
        bodies: [
          { id: "crane", rig: CRANE, place: [[x, 0.1], 0, 0], values: { shoulder: [0, 70], "wrist.pitch": [-10, 20], "wrist.extend": [0.1, 0.3] } },
          { id: "load", rig: rigOf("load", false), place: [0.35, 0, 0], by: { relation: "holds", body: "crane", link: 2 } },
          { id: "post", rig: rigOf("post", false), place: [x + 1.2, 0.2, -0.95] },
        ],
        statements: [{
          type: "relation", id: "holds", during: { type: "interval", from: { type: "instant", id: "start" }, to: null }, meet: "frames",
          a: { type: "body", body: "crane" }, b: { type: "body", body: "load" },
        }],
      });
      const units = unitsOf(motion);
      const placed = placeUnits(motion, units, motion.interval);
      const post: number = units.findIndex(({ body }) => body === 2);
      const pairs: readonly IAskedPair[] = units.flatMap(({ body }, a) => (body === 2 ? [] : [{ a, b: post, law }]));
      const proven = provePlaced(placed, pairs, motion.interval, time);
      const least: number[] = pairs.map(() => Infinity);
      const places: Float64Array = new Float64Array(7 * placed.bodies.links.length);
      for (let step: number = 0; step <= steps; ++step) {
        const second: number = (end * step) / steps;
        placed.place(second, "right", places);
        const read = AutoMoviePhysicsClearanceReading.read({
          bodies: placed.bodies, places, pairs: pairs.map(({ a, b }) => ({ type: "apart", a: placed.slots[a]!, b: placed.slots[b]!, gap: law.gap })),
        });
        assert.ok(read.success);
        for (const [pair, { distance }] of read.value.entries()) {
          least[pair] = Math.min(least[pair]!, distance);
          const { breaches, least: bound } = proven[pair]!;
          assert.ok(bound <= distance + 1e-9, `${distance} m at ${second} s below the proven ${bound} m`);
          if (distance < law.gap - law.slack)
            assert.ok(breaches.some(({ interval }) => interval.start <= second && second <= interval.end), `${distance} m at ${second} s`);
        }
      }
      for (const [pair, { breaches, open }] of proven.entries()) {
        assert.deepEqual(open, []);
        assert.equal(breaches.length, least[pair]! < law.gap - law.slack ? 1 : 0);
        // The deepest pose is told as deep as the slack lets it.
        for (const breach of breaches) assert.ok(breach.least <= least[pair]! + law.slack + 1e-9);
      }
      return proven.map(({ breaches }) => breaches.map(({ interval }) => interval));
    });
    const [near, far] = found as [typeof found[number], typeof found[number]];
    assert.ok(near.some((one) => one.length > 0) && near.some((one) => one.length === 0));
    assert.deepEqual(far.map((one) => one.length), near.map((one) => one.length));
    for (const [index, interval] of near.flat().entries())
      for (const border of ["start", "end"] as const)
        assert.ok(Math.abs(far.flat()[index]![border] - interval[border]) <= time);
  });

  test("placeUnits sweeps only the ancestor closure of queried units across N vs 2N unrelated branches", (): void => {
    const law: IAskedPair["law"] = { type: "clear", isFirstInside: false, gap: 0.05, slack: 0.001, statement: -1, away: true, yields: null };
    const measure = (branchCount: number) => {
      const links: IAutoMovieRigLink[] = [
        { id: "root", mass: null, solids: [box("root-b", { x: 0.08, y: 0.08, z: 0.08 })] },
        { id: "arm", mass: null, solids: [box("tip", { x: 0.15, y: 0.05, z: 0.05 }, { x: 1.6, y: 0, z: 0 })] },
      ];
      const joints: IAutoMovieRigJoint[] = [
        {
          id: "shoulder",
          parent: "root",
          child: "arm",
          frame: { position: { x: 0, y: 0.2, z: 0 }, rotation: still },
          motion: { type: "axes", axes: [{ id: "yaw", motion: "turn", direction: { x: 0, y: 1, z: 0 }, rest: 0, range: { least: -180, most: 180 } }] },
        },
      ];
      const values: Record<string, readonly number[]> = { shoulder: [-20, 40] };
      for (let b: number = 0; b < branchCount; ++b) {
        links.push({ id: `extra-${b}`, mass: null, solids: [box(`eb-${b}`, { x: 0.05, y: 0.05, z: 0.05 })] });
        joints.push({
          id: `extra-j-${b}`,
          parent: "root",
          child: `extra-${b}`,
          frame: { position: { x: 0, y: 0.4 + b * 0.1, z: 0 }, rotation: still },
          motion: { type: "axes", axes: [{ id: "spin", motion: "turn", direction: { x: 0, y: 1, z: 0 }, rest: 0, range: { least: -180, most: 180 } }] },
        });
        values[`extra-j-${b}`] = [0, 30 + b * 5];
      }
      const rig: IAutoMovieRig = { type: "rig", id: `multi-${branchCount}`, materials: [{ id: "steel" }], sites: [], links, joints };
      const motion = playStated({
        end: 1,
        statements: [],
        bodies: [
          { id: "machine", rig, place: [0, 0, [0, 1]], values },
          { id: "post", rig: rigOf("post", false), place: [1.6, 0.2, 0.5] },
        ],
      }).motion;
      const allUnits = unitsOf(motion);
      const queriedUnits = allUnits.filter(({ body, link }) => (body === 0 && link === 1) || body === 1);
      let activeLinksSwept: number = 0;
      const orig = AutoMovieKinematicsTreeSweep.sweep;
      const spy = vi.spyOn(AutoMovieKinematicsTreeSweep, "sweep").mockImplementation((props) => {
        const out = orig(props);
        if (out.success) {
          const { frames } = out.value;
          for (let l: number = 0; l < props.rig.links.length; ++l)
            if (!Number.isNaN(frames[7 * l]!)) ++activeLinksSwept;
        }
        return out;
      });
      try {
        const placed = placeUnits(motion, queriedUnits, motion.interval);
        const [proven] = provePlaced(placed, [{ a: 0, b: 1, law }], motion.interval, 0.001);
        return { proven: proven!, activeLinksSwept, knots: placed.knots?.length ?? 0 };
      } finally {
        spy.mockRestore();
      }
    };
    const n4 = measure(4);
    const n8 = measure(8);
    assert.deepEqual(n8.proven, n4.proven);
    assert.equal(n8.knots, n4.knots);
    assert.equal(n8.activeLinksSwept, n4.activeLinksSwept);
  });

  test("a continuous V-shaped velocity jump through placeUnits -> provePlaced witnesses the crossing without zero-sag pruning (finding 1)", (): void => {
    // Exact clearance-invariance.md control: sphere of radius 1/8 with centre
    // Y(t) = 1/16 + |t - 1/2| / 2 over [0, 1] above level ground at y = 0,
    // gap = 1/64, slack = 1/1024. Continuous position (no break), sharp velocity
    // jump at t = 0.5 (-1/2 -> +1/2 m/s), so placeUnits fills bend with Infinity
    // across 0.5 while both halves [0, 0.5] and [0.5, 1] stay finite.
    // Surface distance at t = 0.5 is 1/16 - 1/8 = -1/16 m, while endpoints clear at +3/16 m.
    const sphereRig: IAutoMovieRig = {
      type: "rig",
      id: "v-sphere",
      materials: [{ id: "steel" }],
      sites: [],
      links: [
        { id: "base", mass: null, solids: [] },
        {
          id: "ball",
          mass: null,
          solids: [{ kind: "sphere", id: "ball-solid", material: "steel", radius: 1 / 8, transform: { position: { x: 0, y: 0, z: 0 }, rotation: still } }],
        },
      ],
      joints: [
        {
          id: "rail",
          parent: "base",
          child: "ball",
          frame: { position: { x: 0, y: 0, z: 0 }, rotation: still },
          motion: {
            type: "axes",
            axes: [{ id: "slide", motion: "slide", direction: { x: 0, y: 1, z: 0 }, rest: 0, range: { least: -1, most: 1 } }],
          },
        },
      ],
    };
    const groundRig: IAutoMovieRig = {
      type: "rig",
      id: "v-ground",
      materials: [{ id: "steel" }],
      sites: [],
      links: [
        {
          id: "ground",
          mass: null,
          solids: [
            {
              kind: "terrain",
              id: "level-ground",
              material: "steel",
              ground: {
                kind: "ground",
                spaceId: "yard",
                surfaceId: "level",
                key: "level",
                rule: { kind: "constant", value: 0 },
                holes: [],
                boundary: [{ x: -2, z: -2 }, { x: 2, z: -2 }, { x: 2, z: 2 }, { x: -2, z: 2 }],
              },
            },
          ],
        },
      ],
    };
    const baseMotion = playStated({
      end: 1,
      statements: [],
      bodies: [
        { id: "slider", rig: sphereRig, place: [0, 0, 0], values: { rail: [5 / 16, 5 / 16] } },
        { id: "floor", rig: groundRig, fixed: true, place: [0, 0, 0] },
      ],
    }).motion;
    const vCurve: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 0.5, 1),
      coefficients: Float64Array.of(
        5 / 16, -0.5, 0, 0,
        1 / 16, 0.5, 0, 0,
      ),
    };
    const motion = withCurve(baseMotion, vCurve);
    const units = unitsOf(motion);
    const placed = placeUnits(motion, units, { start: 0, end: 1 });
    // Continuous position across t = 0.5 (no break), infinite bend across 0.5, finite rates on each half.
    assert.equal(placed.breaks.length, 0);
    const probeWhole = new Float64Array(4 * placed.bodies.links.length);
    placed.bend(0, 1, probeWhole);
    assert.ok(probeWhole.every((v) => v === Infinity), "expected Infinity bend across velocity jump");
    const probeLeft = new Float64Array(4 * placed.bodies.links.length);
    const probeRight = new Float64Array(4 * placed.bodies.links.length);
    placed.bend(0, 0.5, probeLeft);
    placed.bend(0.5, 1, probeRight);
    assert.ok(probeLeft.every((v) => Number.isFinite(v)), "expected finite bend on [0, 0.5]");
    assert.ok(probeRight.every((v) => Number.isFinite(v)), "expected finite bend on [0.5, 1]");
    const law: IAskedPair["law"] = {
      type: "clear",
      isFirstInside: false,
      gap: 1 / 64,
      slack: 1 / 1024,
      statement: -1,
      away: true,
      yields: null,
    };
    const [proven] = provePlaced(placed, [{ a: 0, b: 1, law }], { start: 0, end: 1 }, 1 / 1024);
    assert.ok(proven !== undefined);
    assert.deepEqual(proven.open, []);
    assert.equal(proven.breaches.length, 1);
    assert.ok(
      Math.abs(proven.breaches[0]!.least - (-1 / 16)) <= 1 / 1024 + 1e-12,
      `expected witnessed -1/16 m at 0.5 s, got ${proven.breaches[0]!.least}`,
    );
    assert.ok(
      Math.abs(proven.breaches[0]!.worst - 0.5) <= 1 / 512,
      `expected worst near 0.5 s, got ${proven.breaches[0]!.worst}`,
    );
  });
});
