import type { AutoMovieHumanoidBone } from "@automovie/interface";
import type { IHumanArmBase } from "../kinematics/IHumanArmBase";

import { mirroredPose as humanArmMirrorMirroredPose } from "./mirroredPose";
import { mirroredOthers as humanArmMirrorMirroredOthers } from "./mirroredOthers";
import { opposite as humanArmMirrorOpposite } from "./opposite";

/*
 * The mirror image across the world's x = 0 plane of what an arm is read
 * against, so a left arm is solved as the right arm in the mirror image of its
 * world and mirrored scenes give mirrored paths.
 */

/**
 * A base's mirror image: the pose's left and right joints exchanged, their
 * clinical angles mirrored already, a midline joint's lateral bend and twist
 * and the root's turn negated (`ExerciseKey.mirror`); another body's
 * colliders reflected.
 * Parameter base: The base.
 * Returns: Its mirror image.
 */
export function mirrored(base: IHumanArmBase): IHumanArmBase {
  return {
    pose: humanArmMirrorMirroredPose(base.pose),
    // The pose the speed bound's fingertip is read on, as its mirror image.
    ...(base.tip === undefined ? {} : { tip: humanArmMirrorMirroredPose(base.tip) }),
    ...humanArmMirrorMirroredOthers(base),
    // The own segments the hand rests on, as their mirror images.
    ...(base.restsOwn === undefined
      ? {}
      : {
          restsOwn: base.restsOwn.map(
            (bone: AutoMovieHumanoidBone): AutoMovieHumanoidBone =>
              humanArmMirrorOpposite(bone),
          ),
        }),
    // Each arm's own view, in the same arm order: a mirrored problem keeps
    // its arms' order and turns each to the other side.
    ...(base.arms === undefined ? {} : { arms: base.arms.map(mirrored) }),
  };
}
