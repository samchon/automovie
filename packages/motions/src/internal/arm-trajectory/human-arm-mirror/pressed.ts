import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanColliders,
} from "@automovie/interface";

import { opposite as humanArmMirrorOpposite } from "./opposite";

/**
 * A reflected segment no human body carries with the limb parts pressed on
 * it (`IExternal.pressed`) read on the other side, as its image's frame
 * already is.
 * Parameter image: The segment's reflected frame and shapes.
 * Returns: The image with its pressed parts mirrored; itself without any.
 */
export function pressed(
  image: IAutoMovieMotionHumanColliders.IExternal,
): IAutoMovieMotionHumanColliders.IExternal {
  return image.pressed === undefined
    ? image
    : {
        ...image,
        pressed: {
          ...image.pressed,
          bones: image.pressed.bones.map(
            (bone: AutoMovieHumanoidBone): AutoMovieHumanoidBone =>
              humanArmMirrorOpposite(bone),
          ),
        },
      };
}
