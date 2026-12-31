import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieRig,
  IAutoMovieStagedCurve,
  IAutoMovieStaging,
  IAutoMovieStagingPace,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IPassState } from "../leg-solving/IPassState";
import type { IPasses } from "../leg-solving/IPasses";
import { layBase } from "../root-carrying/layBase";
import { readDeclaration } from "../staging-opening/readDeclaration";
import { leadTargets } from "../target-solving/leadTargets";
import { bindPasses } from "../test/bindPasses";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBarLink } from "../test/trial/createBarLink";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { meetAt } from "../test/trial/meetAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { layWays } from "../way-playing/layWays";
import type { IAskedDuration } from "./IAskedDuration";
import { boundApproaches } from "./boundApproaches";
import { setTimes } from "./setTimes";

const valueOf = <Value>(result: IAutoMovieStagingResult<Value, unknown>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
};

/** A single-hinge crane arm turning an end along a circular arc from 0 to `degrees` under a stated pace. */
function arcStaging(
  degrees: number,
  pace: IAutoMovieStagingPace,
  endSecond?: number,
  steps: number = Math.max(2, Math.round(degrees / 15)),
): IAutoMovieStaging {
  const radius: number = 1;
  const point = (angle: number): IAutoMovieVector3 => {
    const rad: number = (angle * Math.PI) / 180;
    return { x: radius * AutoMovieGeometryMath.sin(rad), y: 0, z: radius * AutoMovieGeometryMath.cos(rad) };
  };
  const rig: IAutoMovieRig = {
    type: "rig", id: "crane",
    materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
    links: [
      createBarLink({ id: "base", from: TRIAL_ORIGIN.position, to: { x: 0, y: 0.1, z: 0 }, radius: 0.05, material: "steel", mass: null, centre: 0.5, gyration: 0.3 }),
      createBarLink({ id: "arm", from: TRIAL_ORIGIN.position, to: { x: 0, y: 0, z: radius }, radius: 0.05, material: "steel", mass: null, centre: 0.5, gyration: 0.3 }),
    ],
    joints: [{
      id: "swing", parent: "base", child: "arm", frame: TRIAL_ORIGIN,
      motion: {
        type: "axes",
        axes: [{ id: "swing", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: null, rest: 0, speed: 59.4, acceleration: 29.7 }],
      },
    }],
    sites: [{ id: "tip", material: "steel", surface: { type: "point" }, on: { type: "link", id: "arm", frame: { position: { x: 0, y: 0, z: radius }, rotation: TRIAL_ORIGIN.rotation } } }],
  };
  const points = Array.from({ length: steps + 1 }, (_, index) => ({
    place: point((degrees * index) / steps),
  }));
  return {
    ...TRIAL_SETTING, id: "crane-arc", end: atMoment("over"),
    bodies: [placeBody("crane", rig, {}, true)],
    statements: [
      momentAt("begin", 0),
      endSecond === undefined
        ? { type: "instant", id: "over", bounds: [{ after: atMoment("begin"), least: 0 }] }
        : momentAt("over", endSecond),
      {
        type: "path", id: "swing-arc", during: spanOf(atMoment("begin"), atMoment("over")), pace,
        course: { type: "points", frame: onBody("crane", "tip"), in: onBody("crane", "base"), attitude: { type: "free" }, points },
      },
    ],
  };
}

/** Lead the targets of the step that owns one body, and bound the time to them. */
function play(staging: IAutoMovieStaging, passes: IPasses = bindPasses(), body: number = 0) {
  const declared = valueOf(readDeclaration({ passes, staging, rig: () => { throw new Error("Inline rig."); } }));
  const ways = valueOf(layWays({ passes, ...declared }));
  const state: IPassState = { durations: [], limits: new Map(), wanted: [], counts: new Map() };
  const timed = valueOf(setTimes({ passes, ...declared, ways, state }));
  const base = { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] };
  const step: number = timed.steps.findIndex(({ stretches }) => stretches.some((one) => one.body === body));
  const { movement, targets, plans } = leadTargets(timed, base, step);
  return { timed, targets, bounds: valueOf(boundApproaches(timed, movement, targets, plans)) };
}

function runBounds(staging: IAutoMovieStaging): readonly IAskedDuration[] {
  return play(staging).bounds;
}

describe("Approach time bounds for path paces", (): void => {
  test("a coarse unreachable path reports its gap and still follows a bounded turn", (): void => {
    for (const angle of [118.8, -118.8]) {
      const passes: IPasses = bindPasses();
      const findings: IPasses.IFinding[] = [];
      let calls: number = 0;
      const { timed, targets } = play(arcStaging(angle, { type: "fastest" }, undefined, 2), {
        ...passes,
        tell: (finding) => findings.push(finding),
        solvePose: (unit, props) => {
          ++calls;
          return passes.solvePose(unit, props);
        },
      });
      const played = timed.ways[0]!;
      const { curve } = played.joints![0]!;
      checkLimits(curve, angle);
      assert.equal(targets.length, 0);
      near(played.interval.end, 4, TRIAL_SETTING.tolerance.time, "turn on the reachable circle");
      near(evaluateStagedCurve(curve, played.interval.end)[0]!, angle, TRIAL_SETTING.tolerance.angle, "endpoint");
      assert.equal(calls, 2 * played.way.joints![0]!.curve.times.length - 1);
      let gap: number = 0;
      for (let i: number = 0; i <= 512; ++i) {
        const t: number = played.interval.end * i / 512;
        const [x, , z] = evaluateStagedCurve(played.place, t);
        const radial: number = Math.abs(Math.sqrt(x! * x! + z! * z!) - 1);
        const q: number = evaluateStagedCurve(curve, t)[0]! * Math.PI / 180;
        const dx: number = x! - AutoMovieGeometryMath.sin(q);
        const dz: number = z! - AutoMovieGeometryMath.cos(q);
        assert.ok(Math.sqrt(dx * dx + dz * dz) <= radial + TRIAL_SETTING.tolerance.distance);
        gap = Math.max(gap, radial);
      }
      assert.ok(gap > TRIAL_SETTING.tolerance.distance);
      assert.deepEqual(findings.map(({ kind, segments }) => [kind, segments]), [
        ["missed", ["statements", 2, "course"]],
      ]);
      assert.ok(Number(findings[0]!.value) > TRIAL_SETTING.tolerance.distance);
      near(Number(findings[0]!.value), gap, TRIAL_SETTING.tolerance.distance, "sampled reach deficit");
    }
  });

  test("a genuine reversal keeps both timed ramps within the joint limits", (): void => {
    for (const angle of [90, -90]) {
      const staging = arcStaging(angle, { type: "fastest" }, undefined, 6);
      const path = staging.statements[2]!;
      assert.ok(path.type === "path" && path.course.type === "points");
      const { points } = path.course;
      const { timed } = play({
        ...staging,
        statements: [...staging.statements.slice(0, 2), {
          ...path, course: { ...path.course, points: [...points, ...points.slice(0, -1).reverse()] },
        }],
      });
      const played = timed.ways[0]!;
      const { curve } = played.joints![0]!;
      checkLimits(curve);
      near(played.interval.end, played.way.shortest!.least, TRIAL_SETTING.tolerance.time, "return clock");
      near(evaluateStagedCurve(curve, played.interval.end)[0]!, 0, TRIAL_SETTING.tolerance.angle, "return");
      const turn: number = curve.times.reduce((best, at) =>
        Math.abs(evaluateStagedCurve(curve, at)[0]!) > Math.abs(evaluateStagedCurve(curve, best)[0]!) ? at : best,
      );
      near(evaluateStagedCurve(curve, turn)[0]!, angle, TRIAL_SETTING.tolerance.angle, "turn");
      near(evaluateStagedCurve(curve, turn, 1)[0]!, 0, 1e-9, "rest at the turn");
    }
  });

  test("a smooth arc keeps one direction through an axis-aligned tangent", (): void => {
    for (const steps of [8, 7, 9]) for (const angle of [118.8, -118.8]) {
      const passes: IPasses = bindPasses();
      let calls: number = 0;
      const { timed } = play(arcStaging(angle, { type: "fastest" }, undefined, steps), {
        ...passes,
        solvePose: (unit, props) => {
          ++calls;
          return passes.solvePose(unit, props);
        },
      });
      const played = timed.ways[0]!;
      const { curve } = played.joints![0]!;
      const { times, coefficients } = curve;
      for (let piece = 0; piece + 1 < times.length; ++piece) {
        const span: number = times[piece + 1]! - times[piece]!;
        const speed = AutoMovieGeometryCubicPieceOperations.cubicRange(coefficients, 4 * piece, 0, span, 1);
        const gain = AutoMovieGeometryCubicPieceOperations.cubicRange(coefficients, 4 * piece, 0, span, 2);
        assert.ok(angle > 0 ? speed.least >= -1e-9 : speed.greatest <= 1e-9);
        assert.ok(Math.max(Math.abs(speed.least), Math.abs(speed.greatest)) <= 59.4);
        assert.ok(Math.max(Math.abs(gain.least), Math.abs(gain.greatest)) <= 29.7);
      }
      for (const second of played.place.times) {
        const [x, , z] = evaluateStagedCurve(played.place, second);
        const turn: number = evaluateStagedCurve(curve, second)[0]! * Math.PI / 180;
        const dx: number = x! - AutoMovieGeometryMath.sin(turn);
        const dz: number = z! - AutoMovieGeometryMath.cos(turn);
        assert.ok(Math.sqrt(dx * dx + dz * dz) <= TRIAL_SETTING.tolerance.distance);
      }
      // At the crossover the two ramps each last two seconds, with no cruise.
      near(played.interval.end, 4, TRIAL_SETTING.tolerance.time, "crossover");
      // One pose at every point and one test of the cubic between each pair.
      assert.equal(calls, 2 * steps + 1);
    }
  });

  test("a played joint keeps the limits throughout each ramp and when stretched", (): void => {
    for (const angle of [90, 150, -38]) {
      const { timed, targets, bounds } = play(arcStaging(angle, { type: "fastest" }));
      assert.equal(targets.length, 0);
      const first = timed.ways[0]!;
      const duration = first.interval.end - first.interval.start;
      const slower = play(arcStaging(angle, { type: "fastest" }, 2 * duration));
      const curve = first.joints![0]!.curve;
      const slow = slower.timed.ways[0]!.joints![0]!.curve;
      const { times, coefficients } = curve;
      for (let i = 0; i + 1 < times.length; ++i) {
        const span = times[i + 1]! - times[i]!;
        const speed = AutoMovieGeometryCubicPieceOperations.cubicRange(coefficients, 4 * i, 0, span, 1);
        const gain = AutoMovieGeometryCubicPieceOperations.cubicRange(coefficients, 4 * i, 0, span, 2);
        assert.ok(Math.max(Math.abs(speed.least), Math.abs(speed.greatest)) <= 59.4);
        assert.ok(Math.max(Math.abs(gain.least), Math.abs(gain.greatest)) <= 29.7);
      }
      near(evaluateStagedCurve(curve, duration)[0]!, angle, TRIAL_SETTING.tolerance.angle, "signed arrival");
      for (const second of times) {
        near(evaluateStagedCurve(slow, 2 * second)[0]!, evaluateStagedCurve(curve, second)[0]!, 1e-9, "stretched place");
        near(2 * evaluateStagedCurve(slow, 2 * second, 1)[0]!, evaluateStagedCurve(curve, second, 1)[0]!, 1e-9, "stretched speed");
      }
      assert.ok(duration >= bounds[0]!.bound.least);
      assert.equal(first.way.shortest!.tight!.by, angle === 150 ? "speed" : "acceleration");
    }
  });

  test("a fastest-pace path uses triangular acceleration time when peak speed is not reached", (): void => {
    const bounds = runBounds(arcStaging(90, { type: "fastest" }));
    assert.equal(bounds.length, 1);
    const [{ bound }] = bounds;
    assert.equal(bound.limit?.field, "acceleration");
    near(bound.least, 2 * Math.sqrt(90 / 29.7), 1e-4, "triangular fastest bound");
  });

  test("a fastest-pace path uses trapezoidal speed+acceleration time when peak speed is reached", (): void => {
    const bounds = runBounds(arcStaging(150, { type: "fastest" }));
    assert.equal(bounds.length, 1);
    const [{ bound }] = bounds;
    assert.equal(bound.limit?.field, "speed");
    near(bound.least, 150 / 59.4 + 59.4 / 29.7, 1e-4, "trapezoidal fastest bound");
  });

  test("an eased-pace approach keeps the eased three-cubic acceleration bound", (): void => {
    const staging: IAutoMovieStaging = {
      ...arcStaging(90, { type: "eased" }, 2),
      statements: [
        momentAt("begin", 0),
        { type: "instant", id: "over", bounds: [{ after: atMoment("begin"), least: 0 }] },
        {
          ...goalOnValue({ id: "reach", at: atMoment("over"), body: "crane", of: "swing", axis: "swing", value: 90, spread: 0 }),
          approach: { from: atMoment("begin"), pace: { type: "eased" } },
        },
      ],
    };
    const bounds = runBounds(staging);
    assert.equal(bounds.length, 1);
    const [{ bound }] = bounds;
    const rest: number = 1 - (3.5 - Math.sqrt(4.25)) / 8;
    const expected: number = Math.sqrt((6 * 90) / (rest * 29.7));
    assert.equal(bound.limit?.field, "acceleration");
    near(bound.least, expected, 1e-3, "eased bound");
  });

  test("airborne joint approaches inside a ballistic gravity flight do not stretch the flight clock, while zero-gravity approaches still bound", (): void => {
    const buildAirborne = (gravityY: number): IAutoMovieStaging => {
      const rig: IAutoMovieRig = {
        type: "rig",
        id: "jumper",
        materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
        links: [
          createBarLink({ id: "base", from: TRIAL_ORIGIN.position, to: { x: 0, y: 0.2, z: 0 }, radius: 0.05, material: "steel", mass: 10, centre: 0.5, gyration: 0.3 }),
          createBarLink({ id: "arm", from: TRIAL_ORIGIN.position, to: { x: 0, y: 0, z: 0.4 }, radius: 0.03, material: "steel", mass: 1, centre: 0.5, gyration: 0.2 }),
        ],
        joints: [{
          id: "swing",
          parent: "base",
          child: "arm",
          frame: TRIAL_ORIGIN,
          motion: {
            type: "axes",
            axes: [{ id: "swing", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: null, rest: 0, speed: 100, acceleration: 200 }],
          },
        }],
        sites: [{
          id: "foot",
          material: "steel",
          surface: { type: "point" },
          on: { type: "link", id: "base", frame: TRIAL_ORIGIN },
        }],
      };
      return {
        ...TRIAL_SETTING,
        gravity: { x: 0, y: gravityY, z: 0 },
        id: "airborne-approach",
        end: atMoment("end"),
        bodies: [
          placeGround(),
          placeBody("jumper", rig, { place: TRIAL_ORIGIN }),
        ],
        statements: [
          momentAt("begin", 0),
          momentAt("takeoff", 0.4),
          momentAt("air", 0.6),
          momentAt("land", 0.8),
          momentAt("end", 1.2),
          meetAt("stand", spanOf(atMoment("begin"), atMoment("takeoff")), onBody("ground", "floor"), onBody("jumper", "foot")),
          meetAt("touch", spanOf(atMoment("land"), atMoment("end")), onBody("ground", "floor"), onBody("jumper", "foot")),
          {
            ...goalOnValue({ id: "tuck", at: atMoment("air"), body: "jumper", of: "swing", axis: "swing", value: 90, spread: 0 }),
            approach: { from: atMoment("takeoff"), pace: { type: "eased" } },
          },
        ],
      };
    };

    const jumper: number = 1;
    const falling = play(buildAirborne(-9.81), bindPasses(), jumper);
    assert.ok(falling.targets.some(({ second }) => second === 0.6), "the approach in flight is posed");
    assert.deepEqual(falling.bounds, []);

    const { timed, targets, bounds } = play(buildAirborne(0), bindPasses(), jumper);
    assert.ok(targets.some(({ second }) => second === 0.6), "the same approach without weight is posed");
    assert.equal(bounds.length, 1);
    const [{ bound }] = bounds;
    assert.deepEqual([timed.schedule.seconds[bound.from], timed.schedule.seconds[bound.to]], [0.4, 0.6]);
    assert.ok(bound.least > 0.2);
  });
});

function checkLimits(
  { times, coefficients }: IAutoMovieStagedCurve,
  direction?: number,
): void {
  for (let i: number = 0; i + 1 < times.length; ++i) {
    const span: number = times[i + 1]! - times[i]!;
    const speed = AutoMovieGeometryCubicPieceOperations.cubicRange(coefficients, 4 * i, 0, span, 1);
    const gain = AutoMovieGeometryCubicPieceOperations.cubicRange(coefficients, 4 * i, 0, span, 2);
    assert.ok(span > 0);
    assert.ok(Math.max(Math.abs(speed.least), Math.abs(speed.greatest)) <= 59.4);
    assert.ok(Math.max(Math.abs(gain.least), Math.abs(gain.greatest)) <= 29.7);
    if (direction !== undefined) assert.ok(direction > 0 ? speed.least >= -1e-9 : speed.greatest <= 1e-9);
    if (i === 0) continue;
    const width: number = times[i]! - times[i - 1]!;
    near(AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, 4 * (i - 1), width), coefficients[4 * i]!, 1e-9, "position seam");
    near(AutoMovieGeometryCubicPieceOperations.cubicRate(coefficients, 4 * (i - 1), width), coefficients[4 * i + 1]!, 1e-9, "velocity seam");
  }
}
