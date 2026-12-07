import type {
  IAutoMovieCurlChainUntilContact,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

import type { IHumanColliderPlacementPlaced } from "../collider-placement/IHumanColliderPlacementPlaced";

/** Placed collider segments as closure colliders. */
export function placed(
  parts: readonly IHumanColliderPlacementPlaced[],
): IAutoMovieCurlChainUntilContact.ICollider[] {
  return parts.flatMap(
    (
      part: IHumanColliderPlacementPlaced,
    ): IAutoMovieCurlChainUntilContact.ICollider[] =>
      part.shapes.map(
        (
          shape: IAutoMoviePhysicalShape,
        ): IAutoMovieCurlChainUntilContact.ICollider => ({
          shape,
          frame: part.pose,
        }),
      ),
  );
}
