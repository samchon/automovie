import { AutoMovieGeometryLoftTopology } from "@automovie/geometry";
import type { IAutoMovieHumanLoftMesh } from "@automovie/interface";

/**
 * Close a ring with a fan to a pole vertex.
 *
 * A bottom pole faces -Y, so its triangles run `(apex, r_i, r_{i+1})`;
 * a top pole faces +Y and reverses them.
 *
 * @param context Buffers to grow.
 * @param ring Ring to close.
 * @param apex Pole vertex index.
 * @param top Whether the pole closes the ring from above.
 */
export function humanLoftMeshCap(
  context: IAutoMovieHumanLoftMesh.IContext,
  ring: readonly number[],
  apex: number,
  top: boolean,
): void {
  AutoMovieGeometryLoftTopology.cap(context.indices, ring, apex, top);
}
