import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionAirborneRotation,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieBodyMomentum,
  IAutoMovieIntegrateAirborneRotation,
  IAutoMovieQuaternion,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AIRBORNE_CORE } from "../../../../tooling/test-runner/src/support/engine/AIRBORNE_CORE";
import { airbornePlaced } from "../../../../tooling/test-runner/src/support/engine/airbornePlaced";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";

/** Rounding of a few unit-mass sums and one finite difference. */
const ROUNDING: number = 1e-9;

/** The identity orientation. */
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** Two thin rings of mass 1 and intrinsic moments (2, 1, 1) at x = -1 and +1. */
const MODEL: IAutoMovieResolveCenterOfMass.IModel = {
  mass: 2,
  segments: (["hips", "head"] as const).map(
    (bone: "hips" | "head"): IAutoMovieResolveCenterOfMass.ISegment => ({
      bone,
      mass: 1,
      point: { x: 0, y: 0, z: 0 },
      inertia: { x: 2, y: 1, z: 1 },
      axes: IDENTITY,
    }),
  ),
};

/**
 * `AutoMovieEngineKinematics.prepareResolveAutoMovieMomentum` reduces posed parts to a
 * centre of mass, an inertia tensor and, between two poses, a linear and
 * angular momentum.
 *
 * Scenarios, on the ring pair spinning about X at 0.25 rad/s:
 *
 * 1. Between the poses at 0.25 s and 0.75 s the centre is the origin and the
 *    linear momentum 0; the angular momentum is 2 rings x 2 kg m^2 x 0.25 rad/s
 *    = (1, 0, 0).
 * 2. The composite tensor is 4 I: the intrinsic (2, 1, 1) plus the parallel-axis
 *    terms (0, 2, 2) of masses 1 at distance 1.
 * 3. An interval of zero seconds is refused.
 * 4. Read-back: for the three-mass body whose head and foot oscillate along z (0.3
 *    sin 2 pi t, the foot opposite) over a one second flight of momentum (35,
 *    6, -4), the angular momentum read from the displayed bones (the shape
 *    turned by the integrated orientation) equals the take-off momentum within
 *    1e-3 relative at 20 instants.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers centre, tensor, interval and pose-based momentum, including a numerical integration read-back and zero interval.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the momentum readers on an explicit ring pair and on sampled displayed numerical bones from a variable-shape flight fixture.
 * @evidence contracts/development/testing.md#independent-expectations Two rings supply angular momentum of one kg m squared/s. The intrinsic and parallel-axis terms sum to four times the identity. The flight read-back uses the imposed take-off momentum as its tolerance reference.
 */
export function test_engine_kinematics_resolve_momentum(): void {
  const bones: ReturnType<typeof prepareRings> = prepareRings();
  const pose: ReturnType<typeof AutoMovieEngineKinematics.prepareResolveAutoMovieMomentumPose> =
    AutoMovieEngineKinematics.prepareResolveAutoMovieMomentumPose(MODEL);
  const between: ReturnType<typeof AutoMovieEngineKinematics.prepareResolveAutoMovieMomentumBetween> =
    AutoMovieEngineKinematics.prepareResolveAutoMovieMomentumBetween(MODEL);
  const before: AutoMovieEngineKinematics.IPosedBody =
    pose(bones(0.25));
  const after: AutoMovieEngineKinematics.IPosedBody =
    pose(bones(0.75));
  const momentum: IAutoMovieBodyMomentum =
    between(before, after, 0.5);
  TestValidator.predicate(
    "stationary centre, spin momentum",
    AutoMovieEngineVector3.length(before.centre) <= ROUNDING &&
      AutoMovieEngineVector3.length(after.centre) <= ROUNDING &&
      AutoMovieEngineVector3.length(momentum.linear) <= ROUNDING &&
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(momentum.angular, { x: 1, y: 0, z: 0 }),
      ) <= ROUNDING,
  );
  const tensor: number[][] =
    AutoMovieEngineKinematics.prepareResolveAutoMovieMomentumInertia(MODEL)(
      bones(0.5),
    );
  TestValidator.predicate(
    "the composite tensor",
    tensor.every((row: number[], i: number): boolean =>
      row.every(
        (value: number, j: number): boolean =>
          Math.abs(value - (i === j ? 4 : 0)) <= ROUNDING,
      ),
    ),
  );
  TestValidator.predicate("read-back of a moving shape", readBack());
  TestValidator.predicate(
    "zero seconds",
    throwsError((): void => {
      between(before, after, 0);
    }),
  );
}

/** The rings, both turned about X by 0.25 rad per second of `t`. */
function prepareRings(): (t: number) => IAutoMovieResolvedBones {
  const place: ReturnType<typeof airbornePlaced> = airbornePlaced([
    "hips",
    "head",
  ]);
  const positions: readonly IAutoMovieVector3[] = [
    { x: -1, y: 0, z: 0 },
    { x: 1, y: 0, z: 0 },
  ];
  const turn: (angle: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  return (t: number): IAutoMovieResolvedBones =>
    place(positions, turn((0.25 * t * 180) / Math.PI));
}

/** Scenario 4: the momentum read from the posed bones is the flight's. */
function readBack(): boolean {
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const place: ReturnType<typeof airbornePlaced> =
    airbornePlaced(["hips", "head", "leftFoot"]);
  const measure: ReturnType<typeof AutoMovieEngineKinematics.prepareResolveAutoMovieMomentum> =
    AutoMovieEngineKinematics.prepareResolveAutoMovieMomentum(AIRBORNE_CORE);
  function shape(t: number): IAutoMovieResolvedBones {
    const oscillation: number = 0.3 * Math.sin(2 * Math.PI * t);
    return place([
      origin,
      { x: 0, y: 0.6, z: oscillation },
      { x: 0, y: -0.6, z: -oscillation },
    ]);
  }
  const momentum: { x: number; y: number; z: number } = { x: 35, y: 6, z: -4 };
  const flight: IAutoMovieIntegrateAirborneRotation.IFlight =
    AutoMovieEngineMotionAirborneRotation.prepareIntegrate({
      history: AutoMovieEngineMotionAirborneRotation.prepareHistory(
        AIRBORNE_CORE,
        shape,
      ),
      start: 0,
      end: 1,
      q0: IDENTITY,
      momentum,
    });
  function turned(t: number): IAutoMovieResolvedBones {
    const q: IAutoMovieQuaternion = flight.orientation(t);
    return shape(t).map(
      (resolved: IAutoMovieResolvedBone | undefined): IAutoMovieResolvedBone | undefined =>
        resolved === undefined
          ? undefined
          : {
              ...resolved,
              worldPosition: AutoMovieEngineQuaternion.rotateVector(
                q,
                resolved.worldPosition,
              ),
              worldRotation: AutoMovieEngineQuaternion.multiply(
                q,
                resolved.worldRotation,
              ),
            },
    );
  }
  const step: number = 1e-3;
  let holds: boolean = true;
  for (let index: number = 1; index <= 20; ++index) {
    const t: number = index / 21;
    const read: IAutoMovieVector3 =
      measure(turned(t - step), turned(t + step), 2 * step).angular;
    holds &&=
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(read, momentum),
      ) /
        AutoMovieEngineVector3.length(momentum) <=
      1e-3;
  }
  return holds;
}
