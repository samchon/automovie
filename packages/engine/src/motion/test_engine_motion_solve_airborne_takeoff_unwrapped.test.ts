import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionAirborneRotation,
  AutoMovieEngineMotionAirborneTakeoff,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieIntegrateAirborneRotation,
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBones,
  IAutoMovieSolveAirborneTakeoff,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { airborneHumanLayout } from "../../../../tooling/test-runner/src/support/engine/airborneHumanLayout";
import type { IHumanFixture } from "../../../../tooling/test-runner/src/support/engine/fixtures/IHumanFixture";
import { humanFixture } from "../../../../tooling/test-runner/src/support/human/fixtures/humanFixture";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/** One degree, in radians. */
const DEGREE: number = Math.PI / 180;

/**
 * `AutoMovieEngineMotionAirborneTakeoff.prepareUnwrapped` reads a flight's attitude as
 * a somersault, a tilt and a twist, each unwrapped over the flight.
 *
 * Scenarios, on the stored average man in a layout (arms lowered to the sides)
 * doing a pure somersault of momentum (50, 0, 0) over one second:
 *
 * 1. Raising one arm 60 degrees sideways by a minimum-jerk profile over [0.1, 0.4]
 *    s produces a tilt and a twist of more than a degree each.
 * 2. Raising the other arm instead gives the mirrored tilt and twist, equal and
 *    opposite within a thousandth of their size, and the same somersault: the
 *    metamorphic relation of a sagittally symmetric body (Yeadon 1993 Part III,
 *    twist from asymmetric arm action).
 * 3. On the shifted interval [2, 3.01], the chart product Rx(3πu) Rz(0.2u)
 *    Ry(-4πu) recovers those signed endpoint angles in a rotated frame.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the observed tilt and twist from raising one arm and the reflection relation obtained by raising the other arm.
 * @evidence contracts/development/testing.md#behavioral-verification Runs the airborne integrator and unwrapped orientation reader on two prescribed arm histories of the same archived humanoid fixture. Both use the stated momentum and flight duration.
 * @evidence contracts/development/testing.md#independent-expectations Sagittal symmetry predicts that left and right versions have opposite tilt and twist with the same somersault. Each tilt and twist must exceed one degree for the relation to be measurable, and the mirrored residuals are bounded relative to the observed left-side magnitudes.
 */
export async function test_engine_motion_solve_airborne_takeoff_unwrapped(): Promise<void> {
  chart();
  const person: IHumanFixture = await humanFixture("m-average");
  const model: IAutoMovieResolveCenterOfMass.IModel =
    AutoMovieEngineKinematics.resolveAutoMovieCenterOfMass(
      person.skeleton,
      person.profile,
    );
  const layout: (
    left: number,
    right: number,
  ) => IAutoMovieResolvedBones =
    airborneHumanLayout(person);
  const interval: IAutoMovieMotionInterval = { start: 0, end: 1 };
  const identity: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
  const unwrap: ReturnType<typeof AutoMovieEngineMotionAirborneTakeoff.prepareUnwrapped> =
    AutoMovieEngineMotionAirborneTakeoff.prepareUnwrapped(identity, interval);
  function attitude(
    side: "left" | "right",
  ): IAutoMovieSolveAirborneTakeoff.IAngles {
    const flight: IAutoMovieIntegrateAirborneRotation.IFlight =
      AutoMovieEngineMotionAirborneRotation.prepareIntegrate({
        history: AutoMovieEngineMotionAirborneRotation.prepareHistory(
          model,
          (
            t: number,
          ): IAutoMovieResolvedBones => {
            const u: number = Math.max(0, Math.min(1, (t - 0.1) / 0.3));
            const up: number = 60 * (10 * u ** 3 - 15 * u ** 4 + 6 * u ** 5);
            return side === "left" ? layout(up, 0) : layout(0, up);
          },
        ),
        ...interval,
        q0: identity,
        momentum: { x: 50, y: 0, z: 0 },
      });
    return unwrap(flight.orientation);
  }
  const left: IAutoMovieSolveAirborneTakeoff.IAngles = attitude("left");
  const right: IAutoMovieSolveAirborneTakeoff.IAngles = attitude("right");
  TestValidator.predicate(
    "one raised arm tilts and twists",
    Math.abs(left.tilt) > DEGREE && Math.abs(left.twist) > DEGREE,
  );
  TestValidator.predicate(
    "the other arm mirrors it",
    Math.abs(left.tilt + right.tilt) <= MIRROR * Math.abs(left.tilt) &&
      Math.abs(left.twist + right.twist) <= MIRROR * Math.abs(left.twist) &&
      Math.abs(left.somersault - right.somersault) <=
        MIRROR * Math.abs(left.somersault),
  );
}

/** The mirror relation holds to a thousandth of the size of the effect. */
const MIRROR: number = 1e-3;

/** The chart at a shifted touchdown and in a rotated reference frame. */
function chart(): void {
  const interval: IAutoMovieMotionInterval = { start: 2, end: 3.01 };
  const duration: number = interval.end - interval.start;
  const rotateX = AutoMovieEngineQuaternion.prepareAxisAngle({
    x: 1,
    y: 0,
    z: 0,
  });
  const rotateY = AutoMovieEngineQuaternion.prepareAxisAngle({
    x: 0,
    y: 1,
    z: 0,
  });
  const rotateZ = AutoMovieEngineQuaternion.prepareAxisAngle({
    x: 0,
    y: 0,
    z: 1,
  });
  const frame: IAutoMovieQuaternion = rotateZ(37);
  const unwrap = AutoMovieEngineMotionAirborneTakeoff.prepareUnwrapped(
    frame,
    interval,
  );
  let time: number = interval.start;
  const angles: IAutoMovieSolveAirborneTakeoff.IAngles = unwrap(
    (t: number): IAutoMovieQuaternion => {
      time = t;
      const u: number = (t - interval.start) / duration;
      return AutoMovieEngineQuaternion.multiply(
        frame,
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.multiply(
            rotateX(540 * u),
            rotateZ(0.2 * u / DEGREE),
          ),
          rotateY(-720 * u),
        ),
      );
    },
  );
  TestValidator.predicate(
    "the shifted touchdown preserves both signed windings and the bounded tilt",
    time === interval.end &&
      nclose(angles.somersault, 3 * Math.PI, 1e-12) &&
      nclose(angles.tilt, 0.2, 1e-12) &&
      nclose(angles.twist, -4 * Math.PI, 1e-12),
  );
}
