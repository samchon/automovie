import type {
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { prepareClipConvexPlan } from "../primitive-meshing/prepareClipConvexPlan";
import { planPieces } from "./planPieces";

// Intersect with each triangle of the actual support domain. This keeps
// narrow patches, edge hits and rims without admitting a hole's interior.
export function supportProbes(
  box: IAutoMovieWorldBounds, boundary: readonly IAutoMovieVector3[], holes: readonly (readonly IAutoMovieVector3[])[],
): IAutoMovieVector3[] {
  const { min, max } = box;
  const clip = prepareClipConvexPlan([
    min,
    { x: max.x, y: min.y, z: min.z },
    max,
    { x: min.x, y: min.y, z: max.z },
  ]);
  return planPieces([...boundary], holes.map((ring) => [...ring])).flatMap(
    clip,
  );
}
