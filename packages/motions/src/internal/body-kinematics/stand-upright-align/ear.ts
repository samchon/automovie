import type { IAutoMovieResolvedBones } from "@automovie/interface";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

/**
 * The head joint, at the atlanto-occipital joint near the ear's height,
 * standing for the ear.
 */
export function ear(map: IAutoMovieResolvedBones): number {
  return map[AutoMovieEngineBoneIndex.head]!.worldPosition.z;
}
