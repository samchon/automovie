import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

/*
 * A bone's record in a body's rig, at the bone's own index
 * (`IAutoMovieMotionHumanBody.bones`). The record returned is the rig's own
 * object, so a caller reads its constraint, axes and rest.
 * Parameter body: The body's index of its bones.
 * Parameter bone: The bone's name.
 * Returns: The record, or undefined when the rig has no bone of that name.
 */
export function readHumanBone(
  body: Pick<IAutoMovieMotionHumanBody, "bones">,
  bone: AutoMovieHumanoidBone,
): IAutoMovieBone | undefined {
  return body.bones[AutoMovieEngineBoneIndex[bone]];
}
