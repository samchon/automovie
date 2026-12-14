import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type { IAutoMovieResolvedBones } from "@automovie/interface";

/**
 * The head joint, at the atlanto-occipital joint near the ear's height,
 * standing for the ear.
 */
export function ear(map: IAutoMovieResolvedBones): number {
  return map[AutoMovieCoreBoneIndex.head]!.worldPosition.z;
}
