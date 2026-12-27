import type { AutoMovieCompilerSide, IAutoMovieRig, IAutoMovieRigJoint, IAutoMovieRigMass, IAutoMovieRigSite } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { createContext } from "../motion-measuring/createContext";
import { keepBearings } from "../motion-measuring/keepBearings";
import { prepareBearingMeasure } from "../motion-measuring/prepareBearingMeasure";
import { prepareRelationAt } from "../motion-measuring/prepareRelationAt";
import { seenSeconds } from "../motion-measuring/seenSeconds";
import { playSquat } from "../test/playSquat";
import { playStated } from "../test/playStated";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { atMoment } from "../test/trial/atMoment";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { loadLimits } from "./loadLimits";

const GRAVITY: number = 9.81;
const [BODY, TRAY, STRONG]: readonly [number, number, number] = [8, 2, 200];

const weighs = (mass: number): IAutoMovieRigMass =>
  ({ mass, centre: TRIAL_ORIGIN.position, moments: { x: 0.1, y: 0.1, z: 0.1 }, products: TRIAL_ORIGIN.position });

/** A face of a square metre that looks up or down. */
const face = (link: string, isDown: boolean, more: Partial<IAutoMovieRigSite> = {}): IAutoMovieRigSite => ({
  id: "face", material: "steel", surface: { type: "patch", outline: [{ x: -0.5, z: -0.5 }, { x: 0.5, z: -0.5 }, { x: 0.5, z: 0.5 }, { x: -0.5, z: 0.5 }] },
  on: { type: "link", id: link, frame: { position: TRIAL_ORIGIN.position, rotation: isDown ? { x: 1, y: 0, z: 0, w: 0 } : TRIAL_ORIGIN.rotation } }, ...more,
});

/** A crate with two trays, one of which rises, on a floor. Its bottom states what it bears and by what it holds on. */
function stand(): IMeasureContext {
  const slides = (id: string): IAutoMovieRigJoint => ({
    id, parent: "body", child: `${id}Tray`, frame: TRIAL_ORIGIN,
    motion: { type: "axes", axes: [{ id: "up", motion: "slide", direction: { x: 0, y: 1, z: 0 }, range: null, rest: 0, strength: { raising: { most: STRONG }, lowering: { most: STRONG } } }] },
  });
  const crate: IAutoMovieRig = {
    type: "rig", id: "crate", materials: [{ id: "steel", friction: 0.6 }],
    links: [{ id: "body", mass: weighs(BODY), solids: [] }, ...["lift", "rest"].map((id) => ({ id: `${id}Tray`, mass: weighs(TRAY), solids: [] }))],
    joints: [slides("lift"), slides("rest")], sites: [face("body", true, { load: 500, pull: 50 })],
  };
  const floor: IAutoMovieRig = {
    type: "rig", id: "floor", materials: [{ id: "steel", friction: 0.6 }], links: [{ id: "body", mass: null, solids: [] }], sites: [face("body", false)],
  };
  const { staging, schedule, motion } = playStated({
    end: 1, bodies: [{ id: "floor", rig: floor, fixed: true }, { id: "crate", rig: crate, values: { lift: [0, 0, 0, 1] } }],
    statements: [{ type: "relation", id: "stands", meet: "surfaces", during: spanOf(atMoment("start")), a: onBody("floor", "face"), b: onBody("crate", "face") }],
  });
  return createContext({ staging, schedule, motion }, null);
}

test("the load of a site and all strengths of a body hear the contacts once at a second", (): void => {
  const context: IMeasureContext = stand();
  const asked: string[] = [];
  const own: ReturnType<typeof prepareBearingMeasure> = prepareBearingMeasure(context);
  const measure: typeof own = {
    ...own,
    bearing: (bodies, second, side, resolution) => {
      asked.push(`${[...bodies].join()} ${second} ${side}`);
      return own.bearing(bodies, second, side, resolution);
    },
  };
  const limits = loadLimits(context, 1, [], true, keepBearings(measure));
  assert.deepEqual(limits.map(({ field }) => field), ["load", "pull", "strength", "strength"]);
  const samples: readonly (readonly [second: number, side: AutoMovieCompilerSide])[] = [[0.25, "right"], [0.5, "left"], [0.5, "right"]];
  for (const [index, limit] of limits.entries()) {
    const [asked] = limit.ask({ start: 0, end: 1 });
    assert.ok(asked);
    const { source } = asked;
    for (const [second, side] of samples) {
      const found = source.read(second, side);
      assert.ok(found.type === "range", JSON.stringify(found));
      // The tray that rises by t^3 speeds up by 6 t, and the floor bears all of it.
      const lifted: number = TRAY * (GRAVITY + 6 * second);
      const wanted: number = [(BODY + TRAY) * GRAVITY + lifted, (BODY + TRAY) * GRAVITY + lifted, lifted / STRONG, (TRAY * GRAVITY) / STRONG][index]!;
      assert.ok(Math.abs(found.first - wanted) <= 1e-6 * wanted, `${limit.field} ${index} at ${second} s: ${found.first} instead of ${wanted}`);
    }
  }
  // One reading for each of the three, and none of them twice.
  assert.equal(new Set(asked).size, asked.length);
  assert.deepEqual(asked, samples.map(([second, side]) => `1 ${second} ${side}`));
});

test("two slides on a pad share one weighing and bearing at each of 62 instants", (): void => {
  const played = playSquat();
  assert.equal(played.schedule.phases.length, 1);
  const base: IMeasureContext = createContext(played, null);
  let tensors: number = 0;
  const bodies = base.staging.bodies.map((body, index) => {
    if (index !== 1) return body;
    const { rig } = body;
    const links = rig.rig.links.map((link, number) => {
      const { mass } = link;
      if (!mass || number !== 0) return link;
      return {
        ...link,
        mass: {
          ...mass,
          get moments(): IAutoMovieRigMass["moments"] {
            ++tensors;
            return mass.moments;
          },
        },
      };
    });
    return { ...body, rig: { ...rig, rig: { ...rig.rig, links } } };
  });
  const context: IMeasureContext = { ...base, staging: { ...base.staging, bodies } };
  const own = prepareBearingMeasure(context);
  let bearings: number = 0;
  const measure = keepBearings({
    ...own,
    bearing: (...args) => {
      ++bearings;
      return own.bearing(...args);
    },
  });
  const limits = loadLimits(context, 1, [], true, measure);
  assert.deepEqual(limits.map(({ field }) => field), ["load", "pull", "strength", "strength"]);
  let samples: number = 0;
  for (const index of [2, 3, 0, 1]) {
    const limit = limits[index]!;
    const [asked] = limit.ask({ start: 0, end: 2 });
    assert.ok(asked);
    for (const start of [0, 1]) {
      const end: number = start + 1;
      for (const second of seenSeconds({ start, end }, [])) {
        ++samples;
        const found = asked.source.read(second, second === end ? "left" : "right");
        assert.ok(found.type === "range", JSON.stringify(found));
        const acceleration: number = (start === 0 ? 1 : -1) * (1.5 * (second - start) - 0.75);
        const wanted: number = index < 2 ? 3 * (GRAVITY + acceleration)
          : index === 2 ? (2 * GRAVITY + 3 * acceleration) / 1000 : (GRAVITY + 2 * acceleration) / 1000;
        assert.ok(Math.abs(found.first - wanted) <= 1e-6 * wanted, `${index} at ${second} s gives ${found.first} for ${wanted}`);
      }
    }
  }
  assert.equal(samples, 4 * 62);
  assert.equal(bearings, 62);
  // Newton and Euler read the inertia of the pad twice, for its turning speed and acceleration.
  assert.equal(tensors, 2 * 62);
  assert.deepEqual(loadLimits(context, 1, [], false).map(({ field }) => field), ["load", "pull"]);
});

test("asking just the site leaves the couplings unread and preserves the stated meeting", (): void => {
  const context = stand();
  let reads: number = 0;
  const bodies = context.staging.bodies.map((body) => ({
    ...body,
    rig: { ...body.rig, get couplings() { ++reads; return body.rig.couplings; } },
  }));
  const counted = { ...context, staging: { ...context.staging, bodies } };
  const meeting = [{ start: 0.2, end: 0.4 }];
  const limits = loadLimits(counted, 1, meeting, false);
  assert.deepEqual(limits.map(({ field, without }) => [field, without]), [["load", meeting], ["pull", meeting]]);
  assert.equal(reads, 0);
  assert.equal(loadLimits(counted, 1, meeting, true).length, 4);
  assert.ok(reads > 0);
});

test("load readings share the prepared first frame and name a relation only once", (): void => {
  const context = stand();
  const [relation] = context.motion.relations;
  assert.ok(relation);
  const calls: number[] = [];
  const select = prepareRelationAt({ relations: [relation, { ...relation }] }, (address) => {
    const index = context.statementAt(address);
    calls.push(index);
    return index;
  });
  const number = context.statementAt(relation.statement);
  assert.deepEqual(calls, []);
  for (let i = 0; i < 32; ++i) {
    assert.equal(select(number), relation);
    assert.equal(select(-1), null);
  }
  assert.deepEqual(calls, [number, number]);
  let frames: number = 0;
  const counted = { ...relation, get a() { ++frames; return relation.a; } };
  const measure = keepBearings(prepareBearingMeasure(context));
  const [load] = loadLimits({ ...context, relationAt: () => counted }, 1, [], false, measure);
  const { source } = load!.ask({ start: 0, end: 1 })[0]!;
  frames = 0;
  for (const second of [0.75, 0.25, 0.5, 0.25]) {
    const read = source.read(second, "right");
    assert.ok(read.type === "range");
    const expected: number = (BODY + 2 * TRAY) * GRAVITY + TRAY * 6 * second;
    assert.ok(Math.abs(read.first - expected) < 1e-6 * expected);
  }
  assert.equal(frames, 0);
});

test("one bearing answer belongs to one side, signed second and resolution", (): void => {
  const measure = prepareBearingMeasure(stand());
  let calls: number = 0;
  const kept = keepBearings({
    ...measure,
    bearing: (...args) => {
      ++calls;
      return measure.bearing(...args);
    },
  });
  for (const second of [-0, 0, -0])
    for (const side of ["right", "left"] as const)
      for (const resolution of [0.005, 0.01, 0.005])
        assert.deepEqual(kept.bearing([1], second, side, resolution), measure.bearing([1], second, side, resolution));
  assert.equal(calls, 8);
});

test("declaring many sites visits each relation once and counts a site once per relation", (): void => {
  const context = stand();
  const body = context.staging.bodies[1]!;
  const relation = context.motion.relations[0]!;
  const measure = keepBearings(prepareBearingMeasure(context));
  for (const n of [32, 64]) {
    const sites = Array.from({ length: n }, (_, i) => face("body", true, { id: "site" + i, load: 500 }));
    const rig = { ...body.rig, rig: { ...body.rig.rig, sites } };
    const staging = { ...context.staging, bodies: [context.staging.bodies[0]!, { ...body, rig }] };
    let reads: number = 0;
    const relations = Array.from({ length: n }, () => ({
      ...relation,
      get a() { ++reads; return relation.b; },
      get b() { ++reads; return relation.b; },
    }));
    const limits = loadLimits({ ...context, staging, motion: { ...context.motion, relations } }, 1, [], false, measure);
    assert.equal(reads, 2 * n);
    assert.equal(limits.length, 1);
    const value = limits[0]!.ask({ start: 0, end: 1 })[0]!.source.read(0.5, "right");
    assert.ok(value.type === "range");
    const force: number = (BODY + 2 * TRAY) * GRAVITY + 3 * TRAY;
    assert.ok(Math.abs(value.first - n * force) <= 1e-6 * n * force);
  }
});

test("a press begins at zero, ends on its left and vanishes between contacts", (): void => {
  const context = stand();
  const relation = context.motion.relations[0]!;
  const relations = [{ start: 0, end: 0.25 }, { start: 0.75, end: 1 }].map((interval) => ({ ...relation, interval }));
  const [load, pull] = loadLimits({ ...context, motion: { ...context.motion, relations } }, 1, [], false,
    keepBearings(prepareBearingMeasure(context)));
  const first = load!.ask({ start: 0, end: 1 })[0]!.source;
  assert.equal(pull!.ask({ start: 0, end: 1 })[0]!.source, first);
  for (const [second, left, right] of [[0, false, true], [0.25, true, false], [0.5, false, false],
    [0.75, false, true], [1, true, false]] as const)
    for (const side of ["left", "right"] as const) {
      const value = first.read(second, side);
      assert.ok(value.type === "range");
      const weight: number = (BODY + 2 * TRAY) * GRAVITY + 6 * second * TRAY;
      const active: boolean = side === "left" ? left : right;
      assert.ok(Math.abs(value.first - (active ? weight : 0)) <= 1e-6 * weight);
    }
});
