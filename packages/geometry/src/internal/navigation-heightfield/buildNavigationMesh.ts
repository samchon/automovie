import type { INavigationCell } from "./INavigationCell";
import type { INavigationFace } from "./INavigationFace";
import type { INavigationFloor } from "./INavigationFloor";
import { appendNavigationFaces } from "./appendNavigationFaces";
import { measureCellClearance } from "./measureCellClearance";

// Build one declared walking surface from prepareNavigationFloors in
// row-major order. Height and radius are integer voxel counts. Exact for
// whole cells only. A route across levels requires an explicit connector.
//
// RecastNavigation 9f4ce64458dfae86e1239c525ddc219c4e9e06f1:
// Recast/Source/RecastFilter.cpp:176–201, Recast.cpp:480–531 and
// Tests/Recast/Tests_RecastFilter.cpp:256–335. Same-height neighbours
// with sufficient headroom share the full requested vertical interval.
export function buildNavigationMesh(
  floors: readonly INavigationFloor[],
  height: number,
  radius: number,
): readonly INavigationFace[] {
  if (!Number.isSafeInteger(height) || height <= 0)
    throw new RangeError("Expected a positive integer height in voxels");
  if (!Number.isSafeInteger(radius) || radius < 0)
    throw new RangeError("Expected a nonnegative integer radius in cells");
  const layers: Map<number, INavigationCell[]> = new Map();
  for (const { x, y, z, headroom } of floors) {
    if (headroom < height) continue;
    let layer: INavigationCell[] | undefined = layers.get(y);
    if (layer === undefined) {
      layer = [];
      layers.set(y, layer);
    }
    layer.push({ x, z, clearance: 0 });
  }
  const faces: INavigationFace[] = [];
  for (const [y, cells] of layers) {
    if (radius > 0) {
      // Even a single surviving cell requires a (2r+1)-wide run.
      if (radius > (cells.length - 1) / 2) continue;
      measureCellClearance(cells);
    }
    appendNavigationFaces(faces, cells, y, radius * radius);
  }
  // RecastRegion.cpp:251–348 flood fill on the merged adjacency graph.
  const stack: INavigationFace[] = [];
  let region: number = 0;
  for (const seed of faces) {
    if (seed.region !== -1) continue;
    seed.region = region;
    stack.push(seed);
    while (stack.length) {
      const face: INavigationFace = stack.pop()!;
      for (const index of face.neighbours) {
        const neighbour: INavigationFace = faces[index]!;
        if (neighbour.region !== -1) continue;
        neighbour.region = region;
        stack.push(neighbour);
      }
    }
    region++;
  }
  return faces;
}
