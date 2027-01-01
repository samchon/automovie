import type { IMeshBind } from "./IMeshBind";
import { frameMeshFace } from "./operations/frameMeshFace";

/**
 * Bind a place to one face of the neutral skin by the shares of the nearest
 * point on it, and keep the way between them on the face's own axes.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the anchors of its patterns on
 *   the skin, ported
 *
 * @param shares Barycentric shares that `closestPointOnTriangle` writes.
 * @returns The binding, or `null` for a face without an area.
 */
export function bindMeshPoint(
  positions: ArrayLike<number>, point: Vector, rows: Vector, shares: ArrayLike<number>,
): IMeshBind | null {
  const axes: readonly [Vector, Vector, Vector] | null = frameMeshFace(
    positions,
    rows,
  );
  if (!axes) return null;
  const way: number[] = point.map((value, axis) =>
    value - rows.reduce((sum, row, corner) => sum + shares[corner]! * positions[3 * row + axis]!, 0));
  const along = (axis: Vector): number => way[0]! * axis[0] +
    way[1]! * axis[1] +
    way[2]! * axis[2];
  return {
    rows,
    shares: [shares[0]!, shares[1]!, shares[2]!],
    offset: [along(axes[0]), along(axes[1]), along(axes[2])],
  };
}

type Vector = IMeshBind.Vector;
