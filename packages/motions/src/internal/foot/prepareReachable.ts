import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";

/**
 * Refuses a planted ankle farther from the hip than the straight leg: the
 * hip's place on the entry pose against the leg's rest length from hip to
 * ankle.
 */
export function prepareReachable(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): (ankle: IAutoMovieVector3) => void {
  const upper: number =
    side === "left"
      ? AutoMovieEngineBoneIndex.leftUpperLeg
      : AutoMovieEngineBoneIndex.rightUpperLeg;
  const foot: number =
    side === "left"
      ? AutoMovieEngineBoneIndex.leftFoot
      : AutoMovieEngineBoneIndex.rightFoot;
  const hip: IAutoMovieVector3 = preparePoseBones(context.body)(
    context.entry.pose,
  )[upper]!.worldPosition;
  const length: number = AutoMovieEngineVector3.distance(
    context.body.rest[upper]!,
    context.body.rest[foot]!,
  );
  return (ankle: IAutoMovieVector3): void => {
    const distance: number = AutoMovieEngineVector3.distance(hip, ankle);
    if (distance > length)
      throw new AutoMovieMotionHumanRefusal({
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
      });
  };
}
