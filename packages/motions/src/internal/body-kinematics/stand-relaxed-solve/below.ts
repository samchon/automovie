import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { readHumanBone } from "../readHumanBone";

/**
 * The given bones and every bone the rig hangs below them.
 */
export function below(
  body: IAutoMovieMotionHumanBody,
  roots: readonly AutoMovieHumanoidBone[],
): readonly AutoMovieHumanoidBone[] {
  const out: AutoMovieHumanoidBone[] = [];
  for (const bone of body.skeleton.bones)
    for (
      let at: AutoMovieHumanoidBone | null | undefined = bone.bone;
      at !== null && at !== undefined;
      at = readHumanBone(body, at)?.parent
    )
      if (roots.includes(at)) {
        out.push(bone.bone);
        break;
      }
  return out;
}
