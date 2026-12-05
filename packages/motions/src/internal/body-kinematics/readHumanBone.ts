import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

/** Read the body's original indexed bone record when it exists. */
export function readHumanBone(
  body: Pick<IAutoMovieMotionHumanBody, "bones">,
  bone: AutoMovieHumanoidBone,
): IAutoMovieBone | undefined {
  return body.bones[AutoMovieEngineBoneIndex[bone]];
}
