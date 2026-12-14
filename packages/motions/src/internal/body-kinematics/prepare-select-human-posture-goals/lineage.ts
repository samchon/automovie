import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

/**
 * A bone and every ancestor of it.
 */
export function lineage(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
): AutoMovieHumanoidBone[] {
  const parent: AutoMovieHumanoidBone | null | undefined =
    body.bones[AutoMovieCoreBoneIndex[bone]]?.parent;
  return parent === undefined || parent === null
    ? [bone]
    : [bone, ...lineage(body, parent)];
}
