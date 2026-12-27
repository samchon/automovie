import type { AutoMovieCompilerSide, IAutoMovieRig, IAutoMovieRigMass, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { standCurve } from "../curve-writing/standCurve";
import type { ICurveKnot } from "../least-work/ICurveKnot";
import { addCurves } from "../least-work/addCurves";
import { correctCurve } from "../least-work/correctCurve";
import { easedWay } from "../least-work/easedWay";
import { knotCurve } from "../least-work/knotCurve";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { createContext } from "../motion-measuring/createContext";
import { prepareBearingMeasure } from "../motion-measuring/prepareBearingMeasure";
import { rootUnderMass } from "../root-carrying/rootUnderMass";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { playStated } from "../test/playStated";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { prepareMassReaders } from "./prepareMassReaders";

const END = 0.3;
const STEP = 0.04;
const GRAVITY = 9.81;
const FEET = ["left", "right"] as const;

for (const share of [0.5, 0.1, 0])
  test(`the arm carries ${share} kg of one kilogram between two planted feet`, (): void => {
    const target = easedWay("scalar", keys(STEP), { type: "eased" }, [0], [])?.way;
    assert.ok(target);
    const cubic = knotCurve("scalar", keys(STEP));
    const first = reach(share, cubic);
    const changed = reach(share, target);
    const before = prepareBearingMeasure(first);
    const stale = prepareBearingMeasure(changed);
    const moved = placeAgain(changed);
    const carried = prepareBearingMeasure(moved);
    const after = prepareBearingMeasure(placeAgain(followRoot(changed, moved)));
    const bend = (7 - Math.sqrt(17)) / 16;
    const width = 1 - bend;
    const middle = 1 - 2 * bend;
    const quarter = STEP * (5 / 32 - (0.5 - 3 / (8 * width) + 1 / (32 * width * middle)));
    assert.ok(quarter > 0.002);
    let greatest = 0;
    // The arm was led by one cubic. Its actual aim eases in and out with zero acceleration.
    for (const second of new Set([...target.times, END / 4, 3 * END / 4])) {
      const u = evaluateStagedCurve(cubic, second)[0]!;
      const e = evaluateStagedCurve(target, second)[0]!;
      const miss = Math.abs(e - u);
      greatest = Math.max(greatest, miss);
      if (second === END / 4 || second === 3 * END / 4)
        near(miss, quarter, 1e-12, "the quarters lie farther apart than the bends");
      if (second === target.times[1] || second === target.times.at(-2)) {
        const first = bend * bend / width;
        near(miss, STEP * (bend * bend * (3 - 2 * bend) - first), 1e-12, "difference at either bend");
        assert.ok(miss > 0.001 && miss < 0.002);
      }
      for (const side of ["right", "left"] as const) {
        if ((second === 0 && side === "left") || (second === END && side === "right")) continue;
        checkPlacement(before, second, side, u, 0);
        const shift = -share * (e - u);
        const slips = share === 0.5 && (second === END / 4 || second === 3 * END / 4);
        checkPlacement(carried, second, side, e, shift, slips);
        checkPlacement(after, second, side, e, share * shift);
        const arm = stale.at(second, side).read(1).links[1]!;
        near(arm.position.x, e, 1e-12, "corrected reach before carrying the mass");
        if (second !== 0 && second !== END) continue;
        // The centre is one metre high. A change of 6d/T² at the tip moves
        // the pressure by 136 mm for half a kilogram, 27 mm even for a tenth.
        const reserve = stale.reserve([1], second, side, 0.001, true);
        assert.ok(typeof reserve === "number");
        const pressure = share * 6 * STEP / (END * END * GRAVITY);
        near(reserve, 0.02 - pressure, 1e-9, "distance to the edge of the patch");
      }
    }
    near(greatest, quarter, 1e-12, "maximum over all the sampled instants");
  });

test("one planted foot alone bears the same weight after a correction", (): void => {
  const changed = reach(0.5, knotCurve("scalar", keys(STEP + 0.001)), true);
  const after = prepareBearingMeasure(placeAgain(changed));
  for (const second of [0, END / 2, END]) {
    const side = second === END ? "left" : "right";
    const answer = after.bearing([1], second, side, 0.001);
    assert.ok("loads" in answer && answer.loads, JSON.stringify(answer));
    assert.equal(answer.loads.length, 1);
    near(answer.loads[0]!.force.y, GRAVITY, 1e-9, "one foot bears the full weight");
  }
});

test("recovering the force alone can leave both feet 10.4 mm off their marks", (): void => {
  const changed = reach(0.5, knotCurve("scalar", keys(STEP + 0.0208)));
  const after = prepareBearingMeasure(placeAgain(changed));
  const { links } = after.at(END, "left").read(1);
  for (const foot of links.slice(2))
    near(foot.position.x, -0.0104, 1e-12, "drift after moving the root");
  checkLoad(after, END, "left");
});

function checkPlacement(
  measure: ReturnType<typeof prepareBearingMeasure>,
  second: number,
  side: AutoMovieCompilerSide,
  target: number,
  shift: number,
  slips = false,
): void {
  const { links } = measure.at(second, side).read(1);
  assert.equal(links.length, 4);
  near(links[1]!.position.x, target + shift, 1e-12, "reach in the world");
  assert.equal(Math.abs(links[1]!.position.x - target) <= 0.001, !slips, "reach within one millimetre");
  for (const { position } of links.slice(2)) {
    near(position.x, shift, 1e-12, "foot follows the root");
    near(position.y, 0, 1e-12, "height of the pad");
    assert.equal(Math.abs(position.x) <= 0.001, !slips, "pad within one millimetre");
  }
  checkLoad(measure, second, side);
}

/** Both pads and the arm oppose the actual displacement of their common root. */
function followRoot(initial: IMeasureContext, moved: IMeasureContext): IMeasureContext {
  const across = ({ motion }: IMeasureContext): IAutoMovieStagedCurve => {
    const { place } = motion.bodies[1]!.placements[0]!;
    const { times, coefficients } = motion.curves[place]!;
    return { kind: "scalar", width: 1, times, coefficients: coefficients.filter((_, i) => i % 12 < 4) };
  };
  const placed = across(moved);
  const correction = addCurves(across(initial), { ...placed, coefficients: placed.coefficients.map((x) => -x) });
  const { motion } = moved;
  const slides = motion.bodies[1]!.coordinates;
  const curves = motion.curves.map((curve, i) =>
    slides.includes(i) ? correctCurve(curve, correction, { start: 0, end: END }) : curve);
  return createContext({ ...moved, motion: { ...motion, curves } }, null);
}

function checkLoad(measure: ReturnType<typeof prepareBearingMeasure>, second: number, side: AutoMovieCompilerSide): void {
  const answer = measure.bearing([1], second, side, 0.001);
  assert.ok("loads" in answer && answer.loads, JSON.stringify(answer));
  assert.equal(answer.loads.length, 2);
  near(answer.loads.reduce((sum, load) => sum + load.force.y, 0), GRAVITY, 1e-9, "weight in newtons");
  near(answer.loads.reduce((sum, load) => sum + load.force.x, 0), 0, 1e-9, "level force in newtons");
  near(answer.loads.reduce((sum, { moment, point, force }) =>
    sum + moment.z + point.x * force.y - point.y * force.x, 0), 0, 1e-9, "moment about the floor in newton metres");
}

/** Refit the root to the same stationary centre with the corrected joints in place. */
function placeAgain(context: IMeasureContext): IMeasureContext {
  const { staging, pieces, motion } = context;
  const interval = { start: 0, end: END };
  const centre = standCurve("place", [0, 1, 0], interval);
  return withTimed(staging.staging, (timed) => {
    const { passes, schedule } = timed;
    const contacts = passes.readContacts({ staging, schedule, pieces, bodies: Int32Array.of(1), phase: 0 });
    assert.ok(contacts.success, JSON.stringify(contacts));
    assert.equal(contacts.value.length, motion.relations.length);
    let sweeps = 0;
    const counted = {
      ...timed,
      passes: {
        ...passes,
        sweepTree: (props: Parameters<typeof passes.sweepTree>[0]) => {
          if (props.want.mass) ++sweeps;
          return passes.sweepTree(props);
        },
      },
    };
    const prepare = prepareMassReaders(counted, pieces);
    const asked = new Set<string>();
    const placed = rootUnderMass(counted, pieces, {
      body: 1, isLed: true, isAhead: false, until: END,
      phases: [{ phase: 0, interval, bodies: [1], contacts: contacts.value, burdens: [] }],
    }, [{ phase: 0, interval, bodies: Int32Array.of(1), centre, load: null, mass: 1 }], () => false, (bodies) => {
      const group = [...bodies];
      const read = prepare(group);
      return (second, side) => {
        assert.deepEqual(group, [1]);
        asked.add(`${Object.is(second, -0) ? "-0" : second} ${side}`);
        return read(second, side);
      };
    });
    assert.ok(asked.has("0 right") && asked.has(END + " left"));
    assert.equal(sweeps, asked.size, "one sweep for each distinct request, whatever the number of feet");
    assert.ok(placed.success, placed.success ? "" : JSON.stringify(placed.errors));
    const index = motion.bodies[1]!.placements[0]!.place;
    const curves = motion.curves.map((curve, i) => i === index ? placed.value.place : curve);
    return createContext({ ...context, motion: { ...motion, curves } }, null);
  });
}

function keys(distance: number): readonly ICurveKnot[] {
  return [{ second: 0, value: [0], rate: [0] }, { second: END, value: [distance], rate: [0] }];
}

/** The root balances the first reach U by moving through −mU/(1−m). All three slides cancel that movement. */
function reach(share: number, arm: IAutoMovieStagedCurve, single: boolean = false): IMeasureContext {
  const floor = createBlockRig({
    id: "floor", mass: null, half: { x: 1, y: 0.5, z: 1 },
    sites: [{ id: "top", frame: { ...TRIAL_ORIGIN, position: { x: 0, y: 0.5, z: 0 } }, patch: { x: 1, z: 1 } }],
  });
  const cancel = knotCurve("scalar", keys(STEP * share / (1 - share)));
  const slide = Array.from(cancel.coefficients);
  const played = playStated({
    end: END,
    bodies: [
      { id: "ground", rig: floor, fixed: true, place: [0, -0.5, 0] },
      {
        id: "pair", rig: pair(share, single), place: [slide.map((x) => -x), 1, 0],
        values: { arm: slide, left: slide, right: slide },
      },
    ],
    statements: FEET.slice(0, single ? 1 : 2).map((site) => ({
      type: "relation", id: site, meet: "surfaces", during: spanOf(atMoment("start")),
      a: onBody("ground", "top"), b: onBody("pair", site + "Pad"),
    })),
  });
  const { motion } = played;
  const body = motion.bodies[1]!;
  const index = body.coordinates[body.rig.coordinates.findIndex(({ of }) => of === "arm")]!;
  assert.ok(index >= 0);
  const curves = motion.curves.map((curve, i) => i === index ? addCurves(cancel, arm) : curve);
  return createContext({ ...played, motion: { ...motion, curves } }, null);
}

function pair(share: number, single: boolean): IAutoMovieRig {
  const weigh = (mass: number): IAutoMovieRigMass => ({
    mass, centre: TRIAL_ORIGIN.position, moments: { x: mass / 100, y: mass / 100, z: mass / 100 }, products: TRIAL_ORIGIN.position,
  });
  return {
    type: "rig", id: "pair", materials: [{ id: "sole", friction: 0.6 }],
    links: [
      { id: "body", mass: weigh(1 - share), solids: [] },
      { id: "arm", mass: weigh(share), solids: [] },
      ...FEET.map((id) => ({ id, mass: weigh(0), solids: [] })),
    ],
    joints: ["arm", ...FEET].map((id) => ({
      id, parent: "body", child: id,
      frame: id === "arm" ? TRIAL_ORIGIN : { ...TRIAL_ORIGIN, position: { x: 0, y: -1, z: id === "left" ? (single ? 0 : 0.1) : -0.1 } },
      motion: { type: "axes", axes: [{ id: "across", motion: "slide", direction: { x: 1, y: 0, z: 0 }, rest: 0, range: null }] },
    })),
    sites: FEET.map((id) => ({
      id: id + "Pad", material: "sole",
      on: { type: "link", id, frame: { ...TRIAL_ORIGIN, rotation: { x: 0, y: 0, z: 1, w: 0 } } },
      surface: {
        type: "patch",
        outline: [{ x: -0.02, z: -0.02 }, { x: 0.02, z: -0.02 }, { x: 0.02, z: 0.02 }, { x: -0.02, z: 0.02 }],
      },
    })),
  };
}
