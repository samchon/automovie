import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const turn = AutoMovieEngineQuaternion.prepareAxisAngle(axis);
  const after = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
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
    if (time <= keys[0]!.time || keys[keys.length - 1]!.time <= time) return wrist;
    const rotation = AutoMovieEngineQuaternion.multiply(
      wrist.rotation,
      turn(intervals[after(time) - 1]!(time)),
    );
    return {
      point: AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.add(
          wrist.point,
          AutoMovieEngineQuaternion.rotateVector(wrist.rotation, contact),
        ),
        AutoMovieEngineQuaternion.rotateVector(rotation, contact),
      ),
      rotation,
    };
  };
}
