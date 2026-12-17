import { AutoMovieCoreBoneIndex, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";

/**
 * Refuses a planted ankle farther from the hip than the straight leg: the
 * hip's place on the entry pose against the leg's rest length from hip to
 * ankle.
 */
export function prepareReachable(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): (
  ankle: IAutoMovieVector3,
  time?: number,
) => IAutoMovieResult<undefined, IAutoMovieMotionError, null> {
  const upper: number =
    side === "left"
      ? AutoMovieCoreBoneIndex.leftUpperLeg
      : AutoMovieCoreBoneIndex.rightUpperLeg;
  const foot: number =
    side === "left"
      ? AutoMovieCoreBoneIndex.leftFoot
      : AutoMovieCoreBoneIndex.rightFoot;
  const hip: IAutoMovieVector3 = preparePoseBones(context.body)(
    context.entry.pose,
  )[upper]!.worldPosition;
  const length: number = AutoMovieCoreVector3.distance(
    context.body.rest[upper]!,
    context.body.rest[foot]!,
  );
  return (
    ankle: IAutoMovieVector3,
    time: number = 0,
  ): IAutoMovieResult<undefined, IAutoMovieMotionError, null> => {
    const distance: number = AutoMovieCoreVector3.distance(hip, ankle);
    if (distance > length)
      return humanValidationFailure(context, [{
        kind: "reach",
        axis: "target",
        value: distance,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: length,
          unit: "metres",
        },
        reason: `the ${side} ankle would lie ${distance.toFixed(3)} m from the hip, beyond the ${length.toFixed(3)} m leg`,
        fix: "bring the target nearer or move the base first",
      }], time, ankle);
    return { success: true, value: undefined };
  };
}
