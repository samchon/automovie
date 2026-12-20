import type { INavigationFloor } from "./INavigationFloor";
import type { IVoxelSpan } from "./IVoxelSpan";

// RecastNavigation 9f4ce64458dfae86e1239c525ddc219c4e9e06f1,
// Recast/Source/RecastRasterization.cpp:104–190, Recast.cpp:450–479,
// Tests/Recast/Tests_RecastRasterization.cpp:4–194. Merge sorted column
// intervals before measuring headroom. Only exactly coincident tops share
// the walkable flag. This preserves the upper surface under buried solids.
export function prepareNavigationFloors(
  width: number,
  columns: readonly (readonly IVoxelSpan[])[],
): readonly INavigationFloor[] {
  if (!Number.isSafeInteger(width) || width <= 0 || columns.length % width)
    throw new RangeError("Expected complete rows of voxel columns");
  const floors: INavigationFloor[] = [];
  for (let i: number = 0; i < columns.length; i++) {
    const spans: IVoxelSpan[] = [];
    for (const { bottom, top, walkable } of columns[i]!) {
      if (
        !Number.isSafeInteger(bottom) ||
        !Number.isSafeInteger(top) ||
        bottom < 0 ||
        top <= bottom
      )
        throw new RangeError(`Invalid solid in voxel column ${i}`);
      spans.push({ bottom, top, walkable });
    }
    if (!spans.length) continue;
    if (spans.length > 1)
      spans.sort((a: IVoxelSpan, b: IVoxelSpan): number => a.bottom - b.bottom);
    let { top, walkable } = spans[0]!;
    for (let j: number = 1; j <= spans.length; j++) {
      const next: IVoxelSpan | undefined = spans[j];
      if (next === undefined || next.bottom > top) {
        if (walkable)
          floors.push({
            x: i % width,
            z: Math.floor(i / width),
            y: top,
            headroom: next === undefined ? Infinity : next.bottom - top,
          });
        if (next === undefined) break;
        top = next.top;
        walkable = next.walkable;
      } else if (next.top > top) {
        top = next.top;
        walkable = next.walkable;
      } else if (next.top === top) walkable ||= next.walkable;
    }
  }
  return floors;
}
