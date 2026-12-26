import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";

import type { IHumanLidBoundaries } from "./IHumanLidBoundaries";
import { deriveHumanLidMargins } from "./deriveHumanLidMargins";

/**
 * Recover the edges of the lids of one prepared skin, once for all that is placed by them.
 *
 * @param skin Immutable prepared skin with triangles.
 * @returns A reader that recovers them on the first read.
 */
export function prepareHumanLidBoundaries(
  { bodyMesh, coordinates, owners }: Pick<IAutoMovieHumanPreparedSkin, "bodyMesh" | "coordinates" | "owners">,
): () => IHumanLidBoundaries {
  let boundaries: IHumanLidBoundaries | undefined;
  return (): IHumanLidBoundaries => {
    boundaries ??= deriveHumanLidMargins({
      positions: bodyMesh.positions, indices: bodyMesh.indices!, coordinates, owners,
    });
    return boundaries;
  };
}
