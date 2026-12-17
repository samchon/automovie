import {
  AutoMovieCoreKeyframeSearch,
  AutoMovieCoreMotionSampling,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanHand,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IWardrobeFootTurn } from "./IWardrobeFootTurn";

/** Read a prepared wrist roll about the same bar point throughout the hold. */
export function prepareTurnWrist(
  contact: IAutoMovieVector3,
  axis: IAutoMovieVector3,
  keys: readonly IWardrobeFootTurn[],
): (
  wrist: IAutoMovieMotionHumanHand.IWrist,
  time: number,
) => IAutoMovieMotionHumanHand.IWrist {
  const { share } = AutoMovieCoreMotionSampling.prepareMinimumJerk();
  const turn = AutoMovieCoreQuaternion.prepareAxisAngle(axis);
  const after = AutoMovieCoreKeyframeSearch.prepareFirstAfter(
    keys.length,
    (i) => keys[i]!.time,
  );
  const intervals = keys.slice(1).map((to, index) => {
    const from = keys[index]!;
    const difference: number = to.turn - from.turn;
    const short: number = difference - 360 * Math.round(difference / 360);
    const rate: number = 1 / (to.time - from.time);
    return (time: number) => from.turn + short * share((time - from.time) * rate);
  });
  return (wrist, time) => {
    if (time <= keys[0]!.time || keys[keys.length -
      1]!.time <= time)
      return wrist;
    const rotation = AutoMovieCoreQuaternion.multiply(
      wrist.rotation,
      turn(intervals[after(time) - 1]!(time)),
    );
    return {
      point: AutoMovieCoreVector3.subtract(
        AutoMovieCoreVector3.add(
          wrist.point,
          AutoMovieCoreQuaternion.rotateVector(wrist.rotation, contact),
        ),
        AutoMovieCoreQuaternion.rotateVector(rotation, contact),
      ),
      rotation,
    };
  };
}
