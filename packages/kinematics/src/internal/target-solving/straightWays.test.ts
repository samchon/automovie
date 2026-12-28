import type {
  IAutoMovieStaging,
  IAutoMovieStagingGoal,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { frameMotion } from "../frame-moving/frameMotion";
import type { IMovement } from "../leg-solving/IMovement";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { knotCurve } from "../least-work/knotCurve";
import { layBase } from "../root-carrying/layBase";
import { nameSecond } from "../staging-opening/nameSecond";
import { drawChain } from "../test/drawChain";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { withTimed } from "../test/trial/withTimed";
import { leadTargets } from "./leadTargets";
import { straightWays } from "./straightWays";

const { distance } = TRIAL_SETTING.tolerance;

const valueOf = <Value>(result: IAutoMovieStagingResult<Value, unknown>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
};

interface IDrawn {
  /** Where the end is at even seconds from the first to the last. */
  readonly places: readonly IAutoMovieVector3[];
  readonly told: readonly IPasses.IFinding[];
}

const STEPS: number = 97;

/** An arm of two hinges about +Y, each a metre long, goes from +X beside its root to another place. */
const draw = (straight: number | undefined, to: IAutoMovieVector3): IDrawn => {
  const goal: IAutoMovieStagingGoal = goalOnPlace("reaches", atMoment("end"), onBody("arm", "tip"), to);
  const staging: IAutoMovieStaging = {
    ...TRIAL_SETTING, id: "draws", end: atMoment("end"),
    bodies: [placeBody("arm", createReachRig("arm", ["y", "y"], 1, 60), {}, true)],
    statements: [momentAt("begin", 0), momentAt("end", 2), straight === undefined ? goal : { ...goal, approach: { straight } }],
  };
  return withTimed(staging, (timed: ITimed): IDrawn => {
    const told: IPasses.IFinding[] = [];
    const start: IMovement = { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] };
    const { movement } = leadTargets({ ...timed, passes: { ...timed.passes, tell: (finding) => void told.push(finding) } }, start, 0);
    const tip = timed.staging.statements.at(-1)!.frames[1]!;
    return {
      told: told.filter(({ segments }) => segments.includes("straight")),
      places: Array.from({ length: STEPS + 1 }, (_, index) =>
        valueOf(frameMotion(timed, movement.pieces, [tip], (2 * index) / STEPS, index === 0 ? "right" : "left"))[0]!.at.position),
    };
  });
};

/** How far a place lies along and beside the line between both ends of a way. */
const onLine = (places: readonly IAutoMovieVector3[], { x, z }: IAutoMovieVector3): readonly [along: number, beside: number] => {
  const [from, to] = [places[0]!, places.at(-1)!];
  const [wayX, wayZ] = [to.x - from.x, to.z - from.z];
  const size: number = Math.sqrt(wayX * wayX + wayZ * wayZ);
  return [((x - from.x) * wayX + (z - from.z) * wayZ) / size, ((x - from.x) * wayZ - (z - from.z) * wayX) / size];
};

const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1.2 };

describe("A way that is straight in space", (): void => {
  test("two monotone slides can leave the line and return between identical positions", () => {
    const rig = drawChain("table", [1, -1].map((y) => ({
      length: 0,
      motion: { type: "axes", axes: [{
        id: "slide", motion: "slide", direction: { x: 0, y, z: 0 }, range: { least: -1, most: 1 }, rest: 0,
      }] },
    })));
    const aim = goalOnPlace("mark", atMoment("end"), onBody("table", "tip"), { x: 0, y: 0.2, z: 0 });
    withTimed({
      ...TRIAL_SETTING, id: "difference", end: atMoment("end"),
      tolerance: { ...TRIAL_SETTING.tolerance, distance: 0.001 },
      bodies: [placeBody("table", rig, {}, true)],
      statements: [momentAt("start", 0), momentAt("end", 1),
        { ...aim, approach: { straight: 1, from: atMoment("start") } }],
    }, (timed) => {
      const base: IMovement = { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] };
      const led = leadTargets(timed, base, 0);
      for (const stopped of [false, true]) {
        const curve = (brake: boolean) => knotCurve("scalar", [0, 1 / 32, 1 / 16, 1].map((second) => ({
          second, value: [0.384 * second], rate: [brake && second === 1 / 32 ? 0 : 0.384],
        })));
        const original = { ...led.movement, pieces: led.movement.pieces.map((one) => ({
          ...one, coordinates: [curve(false), curve(stopped)],
        })) };
        const told: IPasses.IFinding[] = [];
        const observed = { ...timed, passes: {
          ...timed.passes, tell: (finding: IPasses.IFinding) => { told.push(finding); },
        } };
        const passed: number[] = [];
        valueOf(straightWays(observed, original, led.targets, led.plans, (poses) => {
          for (const pose of poses) passed.push(pose.second);
          return { success: true, value: original };
        }));
        const missed = told.filter(({ segments }) => segments.includes("straight"));
        assert.equal(missed.length, stopped ? 1 : 0);
        if (stopped) {
          assert.ok(passed.some((at) => Math.abs(at - 1 / 48) < 1e-10));
          const gap = missed[0]!.value;
          assert.ok(typeof gap === "number" && Math.abs(gap - 0.012 * 4 / 27) < 1e-10);
        } else assert.deepEqual(passed, []);
      }
    });
  });

  test.each([-1, 1])("a short return between the regular probes is drawn to the line, sign %d", (sign) => {
    const rig = drawChain("table", [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }].map((direction) => ({
      length: 0,
      motion: { type: "axes", axes: [{
        id: "slide", motion: "slide", direction, range: { least: -1, most: 1 }, rest: 0,
      }] },
    })));
    const tip = onBody("table", "tip");
    const goal = goalOnPlace("mark", atMoment("end"), tip, { x: 0.2, y: 0, z: 0 });
    const amount = sign * 0.004;
    const drawSide = (straight: number) => withTimed({
      ...TRIAL_SETTING, id: "outAndBack", end: atMoment("end"),
      tolerance: { ...TRIAL_SETTING.tolerance, distance: 0.001 },
      bodies: [placeBody("table", rig, {}, true)],
      statements: [
        momentAt("start", 0), momentAt("out", 1 / 16), momentAt("back", 1 / 8), momentAt("end", 1),
        { ...goal, approach: { straight, from: atMoment("start"), own: [{
          coordinate: { body: "table", of: "joint-2" },
          beside: [
            { from: atMoment("start"), to: atMoment("out"), change: amount },
            { from: atMoment("out"), to: atMoment("back"), change: -amount },
          ],
        }] } },
      ],
    }, (timed) => {
      const told: IPasses.IFinding[] = [];
      const calls: string[] = [];
      const passages: number[] = [];
      const observed = { ...timed, passes: {
        ...timed.passes,
        tell: (finding: IPasses.IFinding) => { told.push(finding); },
        layApproach: (unit: string, request: Parameters<IPasses["layApproach"]>[1]) => {
          for (const target of request.targets)
            for (const pose of target.through) passages.push(pose.second);
          return timed.passes.layApproach(unit, request);
        },
        solvePose: (unit: string, request: Parameters<typeof timed.passes.solvePose>[1]) => {
          if (unit.includes("/straight/")) calls.push(unit);
          return timed.passes.solvePose(unit, request);
        },
      } };
      const base: IMovement = { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] };
      const led = leadTargets(observed, base, 0);
      const where = (second: number) =>
        valueOf(frameMotion(timed, led.movement.pieces, [timed.staging.statements.at(-1)!.frames[1]!], second, "left"))[0]!.at.position;
      assert.ok(Math.abs(where(1).x - 0.2) < 0.001);
      assert.ok(Math.abs(where(1).y) < 0.001);
      if (!straight) {
        assert.deepEqual(calls, []);
        assert.ok(Math.abs(where(1 / 16).y - amount) < 1e-9);
        return;
      }
      // The solver orders clock-independent requests about zero. Check the
      // original unit and the exact time passed on to the curve writer.
      assert.ok(calls.some((unit) => unit.includes(`/${nameSecond(timed, 1 / 16)}/straight/`)), JSON.stringify(calls));
      assert.ok(passages.includes(1 / 16), JSON.stringify(passages));
      assert.deepEqual(told.filter(({ segments }) => segments.includes("straight")), []);
      for (let index = 1; index <= 32; ++index)
        assert.ok(Math.abs(where(index / 256).y) <= 0.001);

      // A turn strictly inside one cubic is also visible. Retain the
      // uncorrected movement to exercise the final finding independently.
      const curve = knotCurve("scalar", [
        { second: 0, value: [0], rate: [0] },
        { second: 1 / 32, value: [0], rate: [amount * 128] },
        { second: 1 / 16, value: [0], rate: [-amount * 128] },
        { second: 3 / 32, value: [0], rate: [0] },
        { second: 1, value: [0], rate: [0] },
      ]);
      const original = { ...led.movement, pieces: led.movement.pieces.map((one) => ({
        ...one, coordinates: one.coordinates.map((value, index) => index === 1 ? curve : value),
      })) };
      const passed: number[] = [];
      valueOf(straightWays(observed, original, led.targets, led.plans, (poses) => {
        for (const pose of poses) passed.push(pose.second);
        return { success: true, value: original };
      }));
      assert.ok(passed.includes(3 / 64));
      const missed = told.filter(({ segments }) => segments.includes("straight"));
      assert.equal(missed.length, 1);
      assert.equal(missed[0]!.kind, "missed");
      assert.ok(typeof missed[0]!.value === "number" && Math.abs(missed[0]!.value - Math.abs(amount)) < 1e-9);
      assert.match(missed[0]!.reason ?? "", /0\.046875 s/);

      // Neither of two declared sides of a short change may be dropped
      // when their separation is less than the clock tolerance.
      const turn = 3 / 64;
      const after = turn + timed.staging.staging.tolerance.time / 2;
      const closePlans = led.plans.map((plan) => ({
        ...plan,
        meets: plan.meets.map((meet) => ({
          ...meet,
          beside: meet.beside.map((side) => ({ ...side, begin: turn, end: after })),
        })),
      }));
      const close: number[] = [];
      valueOf(straightWays(observed, original, led.targets, closePlans, (poses) => {
        for (const pose of poses) close.push(pose.second);
        return { success: true, value: original };
      }));
      assert.deepEqual(close.filter((second) => turn <= second && second <= after), [turn, after]);

      const tiny = { ...observed, staging: {
        ...observed.staging, staging: {
          ...observed.staging.staging, tolerance: { distance: 1e-24, time: 1e-14, angle: 1 },
        },
      } };
      const before = calls.length;
      valueOf(straightWays(tiny, original, led.targets, led.plans, () => assert.fail("unrepresentable passage")));
      assert.equal(calls.length, before);
      assert.equal(told.at(-1)?.kind, "undecided");
    });
    drawSide(0);
    drawSide(1);
  });

  for (const to of [AHEAD, { x: -0.6, y: 0, z: 1.5 }])
    for (const straight of [0.5, 1])
      test(`the end keeps a share of ${straight} of the line to ${to.x}, ${to.z} at every second`, (): void => {
        const plain: IDrawn = draw(undefined, to);
        const { places, told } = draw(straight, to);
        assert.deepEqual(told, []);
        let done: number = 0;
        for (const [index, place] of places.entries()) {
          const [along, beside] = onLine(places, place);
          const [, bowed] = onLine(plain.places, plain.places[index]!);
          // The pose and the way between two poses may each miss by the tolerance.
          assert.ok(Math.abs(beside - (1 - straight) * bowed) <= 2 * distance, `${beside} m beside the line at step ${index}, ${bowed} without a share`);
          assert.ok(along >= done - 2 * distance, `it goes back to ${along} m from ${done} m at step ${index}`);
          done = Math.max(done, along);
        }
      });

  test("a way that asks for nothing, or that is straight already, stays as it is", (): void => {
    const plain: IDrawn = draw(undefined, AHEAD);
    assert.deepEqual(draw(0, AHEAD), plain);
    // Its end stays where it is.
    const there: IAutoMovieVector3 = { x: Math.sqrt(3), y: 0, z: 0 };
    assert.deepEqual(draw(1, there), draw(undefined, there));
  });

  test("a line that no pose keeps is told once, with the metres and the second at which it is left farthest", (): void => {
    // Both hinges end at 170 degrees, so the end comes no nearer to the root than 2 sin 5 degrees.
    const { places, told } = draw(1, { x: -Math.sqrt(3), y: 0, z: 0 });
    assert.equal(told.length, 1);
    const [{ kind, segments, value, reason }] = told as readonly [IPasses.IFinding];
    assert.equal(kind, "missed");
    assert.deepEqual(segments.slice(-2), ["approach", "straight"]);
    const least: number = 2 * 0.08715574274765817;
    assert.ok(typeof value === "number" && value >= least - 2 * distance, `${String(value)} m, and at least ${least} m are missed`);
    assert.match(reason ?? "", /at \d+(\.\d+)? s/);
    const seen: number = Math.max(...places.map((place) => Math.abs(onLine(places, place)[1])));
    assert.ok(seen <= value * 1.1, `${seen} m beside the line, and ${value} m are told`);
  });
});
