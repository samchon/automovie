import type {
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { prepareClipConvexPlan } from "../primitive-meshing/prepareClipConvexPlan";
import { planPieces } from "./planPieces";

/**
 * Find where boxes stand on a support, seen from above.
 *
 * Intersect with each piece of the actual support domain. This keeps narrow patches, edge
 * hits and rims without admitting a hole's interior. The support is divided at the first box.
 */
export function prepareSupportProbes(
  boundary: readonly IAutoMovieVector3[], holes: readonly (readonly IAutoMovieVector3[])[],
): (box: IAutoMovieWorldBounds) => IAutoMovieVector3[] {
  let pieces: IAutoMovieVector3[][] | undefined;
  return ({ min, max }) => {
    pieces ??= planPieces([...boundary], holes.map((ring) => [...ring]));
    return pieces.flatMap(
      prepareClipConvexPlan([
        min,
        { x: max.x, y: min.y, z: min.z },
        max,
        { x: min.x, y: min.y, z: max.z },
      ]),
    );
  };
}
