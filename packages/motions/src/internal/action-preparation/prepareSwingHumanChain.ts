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

import { prepareClampPreparedJoint } from "../prepared-track-sampling/prepareClampPreparedJoint";

/**
 * A chain's joints that display its swing on the driver: each bone's world
 * rotation is its swing applied to its carried rest, read in its parent's frame
 * with its own rest undone and clamped into its range.
 */
export function prepareSwingHumanChain(
  body: IAutoMovieMotionHumanBody,
  chain: readonly AutoMovieHumanoidBone[],
  rests: readonly IAutoMovieQuaternion[],
): (
  driver: IAutoMovieQuaternion,
  pose: IAutoMovieSecondaryChain.IPose,
) => IAutoMovieJointPose[] {
  const links: readonly ILink[] = chain.map(
    (bone: AutoMovieHumanoidBone, i: number): ILink => ({
      carried: rests[i]!,
      rest: body.bones[AutoMovieEngineBoneIndex[bone]]!.rest.rotation,
      clamp: prepareClampPreparedJoint(body, bone),
    }),
  );
  return (
    driver: IAutoMovieQuaternion,
    pose: IAutoMovieSecondaryChain.IPose,
  ): IAutoMovieJointPose[] => {
    let parent: IAutoMovieQuaternion = driver;
    return links.map(
      ({ carried, rest, clamp }: ILink, i: number): IAutoMovieJointPose => {
        const world: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
          pose.segments[i]!.swing,
          AutoMovieEngineQuaternion.multiply(driver, carried),
        );
        const joint: IAutoMovieJointPose = clamp(
          AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(
              AutoMovieEngineQuaternion.inverse(
                AutoMovieEngineQuaternion.multiply(parent, rest),
              ),
              world,
            ),
          ),
        );
        parent = world;
        return joint;
      },
    );
  };
}

/**
 * A bone of the chain.
 */
interface ILink {
  /** Its rest rotation in the driver's frame, as the window opens. */
  carried: IAutoMovieQuaternion;

  /** Its own rest under its parent. */
  rest: IAutoMovieQuaternion;

  /** Its record at a rotation, clamped into its range. */
  clamp: (rotation: IAutoMovieQuaternion) => IAutoMovieJointPose;
}
