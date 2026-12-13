import {
  AutoMovieEngineAir,
  AutoMovieEngineGravity,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieBallisticSolution,
  IAutoMovieMotionProp,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { describePropMotionFinding } from "../../entity-interaction/prop-motion/describePropMotionFinding";
import type { IArcheryFlightAimInput } from "./IArcheryFlightAimInput";
import type { IArcheryFlightAimResult } from "./IArcheryFlightAimResult";

/**
 * Solve the world launch velocity and flight time for a fixed bow-relative
 * arrow speed to strike a world target point, accounting for optional moving
 * carrier velocity (horse or chariot) via Galilean relativity.
 */
export function solveArcheryAim(
  input: IArcheryFlightAimInput,
): IAutoMovieResult<
  IArcheryFlightAimResult | null,
  IAutoMovieMotionProp.IError<"speed" | "target">
> {
  const {
    origin,
    target,
    speed,
    arc = "direct",
    carrierVelocity,
  }: IArcheryFlightAimInput = input;
  const gravity: IAutoMovieVector3 = input.gravity ?? AutoMovieEngineGravity.DOWN;

  if (speed <= 0)
    return {
      success: false,
      value: null,
      errors: [
        describePropMotionFinding(
          "",
          "archeryAim",
          "speed",
          {
            axis: "speed",
            value: speed,
            reason: "arrow launch speed must be positive",
            fix: "supply a positive launch speed in metres per second",
            feasible: {
              kind: "range",
              minimum: 0,
              maximum: null,
              open: "minimum",
              unit: "m/s",
            },
          },
          { point: origin },
        ),
      ],
    };

  const solved: IAutoMovieBallisticSolution | null =
    carrierVelocity === undefined
      ? AutoMovieEngineAir.prepareSolveBallisticLaunch(
          origin,
          speed,
          gravity,
          arc,
        )(target)
      : AutoMovieEngineAir.solveMovingLaunch(
          origin,
          (t: number): IAutoMovieVector3 =>
            AutoMovieEngineVector3.addScaled(target, carrierVelocity, -t),
          speed,
          gravity,
          arc,
        );

  if (solved === null)
    return {
      success: false,
      value: null,
      errors: [
        describePropMotionFinding(
          "",
          "archeryAim",
          "target",
          {
            axis: "target",
            value: target,
            reason: "target lies beyond the ballistic range at the requested launch speed",
            fix: "move the target closer or increase the arrow launch speed",
            feasible: null,
          },
          { point: origin },
        ),
      ],
    };

  const worldVelocity: IAutoMovieVector3 =
    carrierVelocity === undefined
      ? solved.velocity
      : AutoMovieEngineVector3.add(solved.velocity, carrierVelocity);

  return {
    success: true,
    value: {
      velocity: worldVelocity,
      time: solved.time,
    },
  };
}
