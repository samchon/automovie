import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieSecondaryChain,
} from "@automovie/interface";

import { clampPreparedJoint } from "../../perform/internal/clampPreparedJoint";

/*
 * A chain's joints that display its swing on the driver: each bone's world
 * rotation is its swing applied to its carried rest, read in its parent's frame
 * with its own rest undone and clamped into its range.
 */
export function swingHumanChain(
  body: IAutoMovieMotionHumanBody,
  chain: readonly AutoMovieHumanoidBone[],
  rests: readonly IAutoMovieQuaternion[],
  driver: IAutoMovieQuaternion,
  pose: IAutoMovieSecondaryChain.IPose,
): IAutoMovieJointPose[] {
  const worlds: readonly IAutoMovieQuaternion[] = rests.map(
    (rest: IAutoMovieQuaternion, i: number): IAutoMovieQuaternion =>
      AutoMovieEngineQuaternion.multiply(
        pose.segments[i]!.swing,
        AutoMovieEngineQuaternion.multiply(driver, rest),
      ),
  );
  return chain.map(
    (bone: AutoMovieHumanoidBone, i: number): IAutoMovieJointPose =>
      clampPreparedJoint(
        body,
        bone,
        AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.inverse(
              AutoMovieEngineQuaternion.multiply(
                worlds[i - 1] ?? driver,
                body.bones[AutoMovieEngineBoneIndex[bone]]!.rest.rotation,
              ),
            ),
            worlds[i]!,
          ),
        ),
      ),
  );
}
