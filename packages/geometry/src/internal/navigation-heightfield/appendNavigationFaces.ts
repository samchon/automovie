import type { INavigationCell } from "./INavigationCell";
import type { INavigationFace } from "./INavigationFace";

// RecastNavigation 9f4ce64458dfae86e1239c525ddc219c4e9e06f1,
// Recast/Source/RecastRegion.cpp:1405–1492 and RecastMesh.cpp:33–121,
// 1151–1206. For aligned spans, sweep maximal X runs and merge equal
// intervals vertically. This preserves every grid edge without contour
// simplification. Partial edge overlaps form explicit links at T joints.
export function appendNavigationFaces(
  faces: INavigationFace[],
  cells: readonly INavigationCell[],
  y: number,
  radiusSquared: number,
): void {
  let previous: number[] = [];
  let current: number[] = [];
  let row: number = -1;
  let cursor: number = 0;
  for (let i: number = 0; i < cells.length; ) {
    const { x, z, clearance } = cells[i++]!;
    if (clearance < radiusSquared) continue;
    if (row !== z) {
      const spare: number[] = previous;
      previous = current;
      current = spare;
      current.length = 0;
      if (row + 1 !== z) previous.length = 0;
      row = z;
      cursor = 0;
    }
    let end: number = x + 1;
    while (
      i < cells.length &&
      cells[i]!.z === z &&
      cells[i]!.x === end &&
      cells[i]!.clearance >= radiusSquared
    ) {
      i++;
      end++;
    }
    while (cursor < previous.length && faces[previous[cursor]!]!.maxX <= x)
      cursor++;
    const above: number | undefined = previous[cursor];
    if (
      above !== undefined &&
      faces[above]!.minX === x &&
      faces[above]!.maxX === end
    ) {
      faces[above]!.maxZ = z + 1;
      current.push(above);
      continue;
    }
    const neighbours: number[] = [];
    for (let j: number = cursor; j < previous.length; j++) {
      const index: number = previous[j]!;
      if (faces[index]!.minX >= end) break;
      neighbours.push(index);
      faces[index]!.neighbours.push(faces.length);
    }
    current.push(faces.length);
    faces.push({
      minX: x,
      maxX: end,
      minZ: z,
      maxZ: z + 1,
      y,
      neighbours,
      region: -1,
    });
  }
}
