import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineVector3 } from "@automovie/engine";

import { prepareExerciseKeyAt } from "./prepareExerciseKeyAt";
import { prepareStrikingTrunkBones } from "../striking-body/prepareStrikingTrunkBones";

/**
 * Prepare the mean place of bones' origins, or of grip sockets, on a posture.
 * Parameter body: The body.
 * Parameter bones: The bones or grip sockets.
 * Returns: The mean in world metres of a posture, from an exact map for this
 * same body and posture from the caller's synchronous evaluation; when the
 * map is absent the full raw trunk read is retained.
 */
export function prepareExerciseKeyMean(
  body: IAutoMovieMotionHumanBody,
  bones: readonly IAutoMovieMotionHumanExerciseKey.Pin[],
): (
  posture: IAutoMovieMotionHumanPosture,
  resolved?: IAutoMovieResolvedBones,
) => IAutoMovieVector3 {
  const reads: ((resolved: IAutoMovieResolvedBones) => IAutoMovieVector3)[] =
    bones.map(
      (
        bone: IAutoMovieMotionHumanExerciseKey.Pin,
      ): ((resolved: IAutoMovieResolvedBones) => IAutoMovieVector3) =>
        prepareExerciseKeyAt(body, bone),
    );
  const each: number = 1 / bones.length;
  const trunk: ReturnType<typeof prepareStrikingTrunkBones> =
    prepareStrikingTrunkBones(body);
  return (
    posture: IAutoMovieMotionHumanPosture,
    resolved?: IAutoMovieResolvedBones,
  ): IAutoMovieVector3 => {
    const placed: IAutoMovieResolvedBones = resolved ?? trunk(posture);
    let sum: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (const read of reads)
      sum = AutoMovieEngineVector3.add(sum, read(placed));
    return AutoMovieEngineVector3.scale(sum, each);
  };
}
