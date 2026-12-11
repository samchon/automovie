import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type { AutoMovieHumanoidBone, IAutoMovieVector3 } from "@automovie/interface";

import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import type { IHumanFittedKeys } from "../prepared-tracks/IHumanFittedKeys";
import { placeHumanFittedKeys } from "../prepared-tracks/placeHumanFittedKeys";
import { prepareHumanCurve } from "../prepared-tracks/prepareHumanCurve";

/** Refine the pursuit against the fitted targets on the underlying action. */
export function prepareHumanLiveGazeKeys<Key extends ITimedGazeKey>(
  bones: readonly AutoMovieHumanoidBone[],
  times: readonly number[],
  fit: (t: number) => Key,
  value: (bone: AutoMovieHumanoidBone, key: Key) => IAutoMovieVector3,
): ReturnType<typeof placeHumanFittedKeys<Key>> {
  if (times.length === 1) {
    const value: IHumanFittedKeys<Key> = { times: [...times], keys: [fit(times[0]!)] };
    return { success: true, value };
  }
  const bound: number = AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE;
  return placeHumanFittedKeys({
    type: "direct",
    times,
    fit,
    error(keys: readonly Key[]): (t: number) => number {
      const reads: readonly ((t: number) => IAutoMovieVector3)[] = bones.map(
        (bone: AutoMovieHumanoidBone): (t: number) => IAutoMovieVector3 =>
          prepareReadPreparedVector(prepareHumanCurve({
            type: "vector",
            keys: keys.map((key: Key): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
              type: "pass",
              time: key.time,
              value: value(bone, key),
            })),
          })),
      );
      return (t: number): number => {
        const wanted: Key = fit(t);
        let error: number = 0;
        for (const [i, bone] of bones.entries())
          error = Math.max(error, AutoMovieEngineVector3.distance(
            reads[i]!(t),
            value(bone, wanted),
          ));
        return error / bound;
      };
    },
  });
}

/** A fitted gaze key's time in the prepared action. */
interface ITimedGazeKey {
  time: number;
}
