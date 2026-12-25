import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { ITouchPair } from "./ITouchPair";

/**
 * See a pair whose lower side is stated in the world from the frame that names that side.
 *
 * @param place That frame in the world, or `null` where its body stands in the axes of the world.
 */
export function standTouch(
  pair: ITouchPair,
  place: IAutoMovieRigidTransform | null,
): ITouchPair {
  if (pair.under.at !== null || place === null) return pair;
  return {
    ...pair,
    under: { ...pair.under, at: AutoMovieGeometryRigidTransform.inverse(place) },
  };
}
