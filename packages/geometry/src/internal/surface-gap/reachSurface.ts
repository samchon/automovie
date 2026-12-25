import type { ISurfaceGapBody } from "./ISurfaceGapBody";
import type { ISurfaceGapWorkspace } from "./ISurfaceGapWorkspace";
import { turnPlaced } from "./turnPlaced";

/**
 * How far the box around a placed surface goes along a direction of the common frame: its greatest
 * coordinate along it.
 *
 * @param side 0 for A and 1 for B.
 */
export function reachSurface(
  { nodes, floor }: ISurfaceGapBody,
  side: 0 | 1,
  { placed, floors, way }: ISurfaceGapWorkspace,
  x: number,
  y: number,
  z: number,
): number {
  const at: number = 7 * side;
  turnPlaced(placed, at, -1, x, y, z, way);
  let reach: number = x * placed[at]! +
    y * placed[at +
    1]! +
    z * placed[at +
    2]!;
  for (let axis: number = 0; axis < 3; ++axis) {
    const low: number = axis === 1 && floor !== null
      ? floors[side]
      : nodes[axis]!;
    reach += way[axis]! * (way[axis]! > 0 ? nodes[3 + axis]! : low);
  }
  return reach;
}
