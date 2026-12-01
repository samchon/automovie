import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readPreparedVector } from "../../perform/internal/readPreparedVector";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import type { IHumanShuffle } from "./IHumanShuffle";
import { prepareHumanRootTrack } from "./prepareHumanRootTrack";

/*
 * The root over stepping feet: it follows the mean of the two ankles'
 * displacement from the entry's, keyed wherever a foot is, and turns its
 * heading with the stance.
 */
export function prepareHumanShuffleRoot(
  context: IAutoMovieMotionHumanActionContext,
  shuffle: IHumanShuffle,
  legs: readonly IAutoMovieMotionHumanPreparedLimb[],
): IAutoMovieMotionHumanPreparedRoot {
  const times: readonly number[] = [
    shuffle.lift,
    ...legs.flatMap(
      (leg: IAutoMovieMotionHumanPreparedLimb): readonly number[] =>
        leg.position.times,
    ),
    shuffle.lift + shuffle.count * shuffle.span,
  ]
    .sort((a: number, b: number): number => a - b)
    .filter(
      (time: number, i: number, all: readonly number[]): boolean =>
        i === 0 || time > all[i - 1]!,
    );
  return prepareHumanRootTrack({
    from: shuffle.lift,
    to: shuffle.duration,
    position: times.map(
      (time: number, i: number): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
        type: i === 0 || i === times.length - 1 ? "stop" : "pass",
        time,
        value: legs.reduce(
          (
            root: IAutoMovieVector3,
            leg: IAutoMovieMotionHumanPreparedLimb,
          ): IAutoMovieVector3 =>
            AutoMovieEngineVector3.addScaled(
              root,
              AutoMovieEngineVector3.horizontal(
                AutoMovieEngineVector3.subtract(
                  readPreparedVector(leg.position, time),
                  shuffle.entry[leg.limb === "leftLeg" ? "left" : "right"]
                    .ankle,
                ),
              ),
              0.5,
            ),
          context.entry.posture.root,
        ),
      }),
    ),
    rotation: Array.from(
      { length: shuffle.count + 1 },
      (
        _unused: unknown,
        k: number,
      ): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
        type: "stop",
        time: shuffle.lift + k * shuffle.span,
        value: humanPostureHeading({
          ...context.entry.posture,
          yaw: shuffle.yaw + shuffle.turn * k,
        }),
      }),
    ),
  });
}
