import { prepareNearestSurfacePoint } from "../mesh-nearest/prepareNearestSurfacePoint";
import type { IPatchMesh } from "./IPatchMesh";

/** Greatest distance from one patch's own vertices to another's triangles. */
export function measurePatchMove(from: IPatchMesh, to: IPatchMesh): number {
  const nearest: ReturnType<typeof prepareNearestSurfacePoint> =
    prepareNearestSurfacePoint(to.positions, to.triangles);
  let greatest: number = 0;
  for (let at: number = 3 * from.fixed; at < from.positions.length; at += 3)
    greatest = Math.max(
      greatest,
      nearest(from.positions.slice(at, at + 3))?.distance ?? Infinity,
    );
  return greatest;
}
