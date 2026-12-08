import { nclose, qclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieIntegrateAirborneRotation,
  IAutoMovieQuaternion,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBones,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionAirborneRotation,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
  type AutoMovieEngineKinematicsTypes,
} from "../index";
import { qunit } from "../internal/test/archetypes/qunit";
import { AIRBORNE_CORE } from "../internal/test/engine/AIRBORNE_CORE";
import { airbornePlaced } from "../internal/test/engine/airbornePlaced";

/** The identity orientation. */
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** The centre of mass at rest, and the hip's place. */
const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/** The span of the flight, in seconds. */
const SPAN: { start: number; end: number } = { start: 0.5, end: 1 };

/** A unit-mass point of moment 2 on a bone. */
function segment(
  bone: AutoMovieHumanoidBone,
): IAutoMovieResolveCenterOfMass.ISegment {
  return {
    bone,
    mass: 1,
    point: ORIGIN,
    inertia: { x: 2, y: 2, z: 2 },
    axes: IDENTITY,
  };
}

/** The two-mass model: a hip at rest and a head at (0, 1, t^3). */
const MODEL: IAutoMovieResolveCenterOfMass.IModel = {
  mass: 2,
  segments: [segment("hips"), segment("head")],
};

const placePair: ReturnType<typeof airbornePlaced> = airbornePlaced([
  "hips",
  "head",
]);

describe("AutoMovieEngineMotionAirborneRotation.prepareHistory", (): void => {
  /**
   * `AutoMovieEngineMotionAirborneRotation.prepareHistory` reads a shape history from
   * posed bones: the body's inertia and its relative angular momentum at any
   * time.
   *
   * Two unit masses, a hip at rest and a head at (0, 1, t^3), have relative
   * angular momentum (3 t^2 / 2, 0, 0): the hip has zero speed, the y offsets are
   * exactly 0.5 from the centre, and the head moves along z at 3 t^2.
   *
   * Scenarios:
   *
   * 1. On the span [0.5, 1] the read at the ends and one DELTA inside them is (1.5
   *    t^2, 0, 0) within DELTA^2 plus rounding (the second order of the stencil),
   *    the transverse components zero within rounding.
   * 2. The read is continuous at the boundary stencil: either side of one DELTA from
   *    each end it differs by at most the analytic rate 6 t times the time
   *    separation, plus rounding.
   * 3. Two thin rings of mass 1 and intrinsic moments (2, 1, 1) at x = -1 and +1,
   *    both turned about X at 0.25 rad/s, have at t = 0.5 the composite moments
   *    (4, 4, 4) (parallel axes add (0, 2, 2)), a unit frame and relative
   *    momentum (1, 0, 0) (2 x 2 x 0.25).
   * 4. Reading times out of order preserves the same physical values.
   * 5. Given the span, a head moving only before take-off or only after touchdown
   *    reads no relative momentum at that end, a non-zero one across it without;
   *    a head moving as sin t reads one-sided as central within DELTA^2 relative
   *    (its momentum is a cosine, |L''| = |L|, and each read errs by under L''
   *    DELTA^2 / 4).
   * 6. Rated cubic motion uses the exact derivative; touchdown falls back to
   *    second-order differencing when its analytic rate is absent.
   * 7. A fixed spherical hip of moment 2 and momentum 2 X turns by one radian
   *    over [2, 3] with two logical boundaries. A missing hip is refused.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Names endpoint and interior momentum stencils, continuity across stencil boundaries, composite ring inertia, repeatability, and clipping to flight time.
   * @evidence contracts/development/testing.md#behavioral-verification Calls the airborne history reader on typed synthetic bone poses and checks both the returned physics and repeated reads out of order. The bounded and unbounded histories distinguish motion before take-off and after landing.
   * @evidence contracts/development/testing.md#independent-expectations A unit mass at (0, 1, t³) and one at the origin give (1.5t², 0, 0) relative momentum. The second-order stencil budget accounts for truncation and floating-point rounding. Two opposite rings give principal moments (4, 4, 4) and (1, 0, 0) spin momentum by parallel axes.
   */
  test("reads the shape history's inertia and relative momentum", (): void => {
    rings();
    rated();
    fixed();
    assert.ok(span(), "the span of the flight");
    const history: IAutoMovieIntegrateAirborneRotation.IHistory =
      AutoMovieEngineMotionAirborneRotation.prepareHistory(MODEL, bones, SPAN);
    const delta: number = AutoMovieEngineMotionAirborneRotation.DELTA;
    const epsilon: number = Number.EPSILON;
    const gamma2: number = (2 * epsilon) / (1 - 2 * epsilon);
    // Rounding of three weighted moments of cubes (see the stencil's error
    // analysis): each is below 2, with relative error 4 gamma2 / delta + 2 eps.
    const rounding: number =
      3 * ((4 * gamma2) / delta + 2 * epsilon) + (4 + 2 + 16) * epsilon;
    const eta: number = delta ** 3;
    let atEnds: boolean = true;
    for (const t of [
      SPAN.start,
      SPAN.start + delta,
      SPAN.end - delta,
      SPAN.end,
    ]) {
      const value: IAutoMovieVector3 = history(t).relative;
      atEnds &&=
        Math.abs(value.x - 1.5 * t * t) <= delta * delta + rounding &&
        Math.hypot(value.y, value.z) <= rounding;
    }
    assert.ok(atEnds, "the cubic head's momentum");
    let continuous: boolean = true;
    for (const t of [SPAN.start + delta, SPAN.end - delta])
      continuous &&=
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(
            history(t + eta).relative,
            history(t - eta).relative,
          ),
        ) <=
        6 * SPAN.end * eta + rounding;
    assert.ok(continuous, "continuity at the boundary stencil");
    const query: number = SPAN.start + delta / 4;
    const first: IAutoMovieIntegrateAirborneRotation.IInstant = history(query);
    const before: readonly number[] = values(first);
    history(SPAN.end);
    const renewed: IAutoMovieIntegrateAirborneRotation.IInstant =
      history(query);
    assert.ok(
      values(renewed).every((value: number, index: number): boolean =>
        nclose(value, before[index]!, rounding),
      ),
      "revisiting an instant preserves its physical values",
    );
  });
});

/** The posed bones at a time, the head's z a cube of it. */
function bones(
  t: number,
): IAutoMovieResolvedBones {
  return placePair([ORIGIN, { x: 0, y: 1, z: t * t * t }]);
}

/** The ten numbers of an instant: moments, frame and relative momentum. */
function values(
  value: IAutoMovieIntegrateAirborneRotation.IInstant,
): readonly number[] {
  return [
    value.inertia.moments.x,
    value.inertia.moments.y,
    value.inertia.moments.z,
    value.inertia.rotation.x,
    value.inertia.rotation.y,
    value.inertia.rotation.z,
    value.inertia.rotation.w,
    value.relative.x,
    value.relative.y,
    value.relative.z,
  ];
}

/** The ring pair of scenario 3. */
function rings(): void {
  const model: IAutoMovieResolveCenterOfMass.IModel = {
    mass: 2,
    segments: (["hips", "head"] as const).map(
      (bone: "hips" | "head"): IAutoMovieResolveCenterOfMass.ISegment => ({
        bone,
        mass: 1,
        point: ORIGIN,
        inertia: { x: 2, y: 1, z: 1 },
        axes: IDENTITY,
      }),
    ),
  };
  const positions: readonly IAutoMovieVector3[] = [
    { x: -1, y: 0, z: 0 },
    { x: 1, y: 0, z: 0 },
  ];
  const turn: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  const posed = (t: number): IAutoMovieResolvedBones =>
    placePair(positions, turn((0.25 * t * 180) / Math.PI));
  const history: IAutoMovieIntegrateAirborneRotation.IHistory =
    AutoMovieEngineMotionAirborneRotation.prepareHistory(model, posed, {
      start: 0,
      end: 1,
    });
  const instant: IAutoMovieIntegrateAirborneRotation.IInstant = history(0.5);
  assert.ok(
    AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(instant.inertia.moments, {
        x: 4,
        y: 4,
        z: 4,
      }),
    ) <= 1e-12,
    "the ring pair's composite moments",
  );
  assert.ok(qunit(instant.inertia.rotation), "the ring pair's unit frame");
  assert.ok(
    AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(instant.relative, {
        x: 1,
        y: 0,
        z: 0,
      }),
    ) <= 1e-9,
    "the ring pair's relative momentum",
  );
}

/** Scenario 5: the flight's span bounds the differencing of the shape. */
function span(): boolean {
  const place: ReturnType<typeof airbornePlaced> = airbornePlaced([
    "hips",
    "head",
    "leftFoot",
  ]);
  const foot: IAutoMovieVector3 = { x: 0, y: -0.6, z: 0 };
  const nodding: (
    z: (t: number) => number,
  ) => (
    t: number,
  ) => IAutoMovieResolvedBones =
    (
      z: (t: number) => number,
    ): ((
      t: number,
    ) => IAutoMovieResolvedBones) =>
    (t: number): IAutoMovieResolvedBones =>
      place([ORIGIN, { x: 0, y: 0.6, z: z(t) }, foot]);
  const sides: { start: number; end: number } = { start: 0.5, end: 1 };
  function lag(
    shape: (
      t: number,
    ) => IAutoMovieResolvedBones,
    at: number,
    within?: { start: number; end: number },
  ): IAutoMovieVector3 {
    return AutoMovieEngineMotionAirborneRotation.prepareHistory(
      AIRBORNE_CORE,
      shape,
      within,
    )(at).relative;
  }
  const pushed = nodding((t: number): number => 0.3 * Math.min(0, t - 0.5));
  const landed = nodding((t: number): number => 0.3 * Math.max(0, t - 1));
  let holds: boolean =
    AutoMovieEngineVector3.length(lag(pushed, 0.5)) > 0.1 &&
    AutoMovieEngineVector3.length(lag(pushed, 0.5, sides)) === 0 &&
    AutoMovieEngineVector3.length(lag(landed, 1, sides)) === 0;
  const smooth = nodding((t: number): number => 0.3 * Math.sin(t));
  for (const at of [0.5, 1]) {
    const central: IAutoMovieVector3 = lag(smooth, at);
    holds &&=
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(lag(smooth, at, sides), central),
      ) <=
      AutoMovieEngineMotionAirborneRotation.DELTA ** 2 *
        AutoMovieEngineVector3.length(central);
  }
  return holds;
}

/** Check the simultaneous-rate and finite-difference paths on the cubic. */
function rated(): void {
  const history: IAutoMovieIntegrateAirborneRotation.IHistory =
    AutoMovieEngineMotionAirborneRotation.prepareRated(
      MODEL,
      bones,
      (t: number): ReturnType<AutoMovieEngineMotionAirborneRotation.IRates> => {
        if (t === SPAN.end) return undefined;
        const rates: (AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsBoneRate | undefined)[] = [];
        rates[AutoMovieEngineBoneIndex.hips] = { linear: ORIGIN, angular: ORIGIN };
        rates[AutoMovieEngineBoneIndex.head] = {
          linear: { x: 0, y: 0, z: 3 * t * t },
          angular: ORIGIN,
        };
        return rates;
      },
      SPAN,
    );
  const delta: number = AutoMovieEngineMotionAirborneRotation.DELTA;
  assert.ok(
    nclose(history(0.75).relative.x, 1.5 * 0.75 ** 2, 1e-12),
    "rated motion uses the exact derivative",
  );
  assert.ok(
    nclose(history(SPAN.end).relative.x, 1.5 - delta ** 2, 1e-9),
    "rated motion falls back to differencing at touchdown",
  );
}

/** Check constructor-proved constant rotation and both endpoint holds. */
function fixed(): void {
  const model: IAutoMovieResolveCenterOfMass.IModel = {
    mass: 1,
    segments: [segment("hips")],
  };
  const skeleton: IAutoMovieSkeleton = {
    id: "fixed-hip",
    bones: [
      {
        bone: "hips",
        parent: null,
        rest: {
          translation: ORIGIN,
          rotation: IDENTITY,
          scale: { x: 1, y: 1, z: 1 },
        },
        constraint: null,
      },
    ],
  };
  const interval: IAutoMovieIntegrateAirborneRotation.IHistorySpan = {
    start: 2,
    end: 3,
  };
  const source: IAutoMovieResolvedBones = airbornePlaced(["hips"])([ORIGIN]);
  const history: IAutoMovieIntegrateAirborneRotation.IHistory | undefined =
    AutoMovieEngineMotionAirborneRotation.prepareFixed(
      model,
      skeleton,
      source,
      interval,
    );
  if (history === undefined) throw new Error("The fixed hip was refused");
  const flight: IAutoMovieIntegrateAirborneRotation.IFlight =
    AutoMovieEngineMotionAirborneRotation.prepareIntegrate({
      history,
      ...interval,
      q0: IDENTITY,
      momentum: { x: 2, y: 0, z: 0 },
    });
  assert.equal(flight.knots, 2, "the fixed hip's two logical boundaries");
  assert.ok(
    nclose(AutoMovieEngineVector3.length(history(2.5).relative), 0, 1e-12),
    "the fixed hip has no relative momentum",
  );
  for (const t of [3.1, 2.4, 1.9, 2.4]) {
    const half: number = (Math.min(3, Math.max(2, t)) - 2) / 2;
    assert.ok(
      qclose(
        flight.orientation(t),
        { x: Math.sin(half), y: 0, z: 0, w: Math.cos(half) },
        1e-12,
      ),
      `the fixed hip turns at one radian per second at ${t} s`,
    );
  }
  assert.equal(
    AutoMovieEngineMotionAirborneRotation.prepareFixed(
      model,
      skeleton,
      [],
      interval,
    ),
    undefined,
    "a missing hip is refused",
  );
}
