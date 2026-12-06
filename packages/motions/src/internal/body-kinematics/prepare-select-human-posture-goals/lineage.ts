import type {
  IAutoMovieMotionHumanBody,
  AutoMovieHumanoidBone,
} from "@automovie/interface";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

/**
 * A bone and every ancestor of it.
 */
export function lineage(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
): AutoMovieHumanoidBone[] {
  const parent: AutoMovieHumanoidBone | null | undefined =
    body.bones[AutoMovieEngineBoneIndex[bone]]?.parent;
  return parent === undefined || parent === null
    ? [bone]
    : [bone, ...lineage(body, parent)];
}
