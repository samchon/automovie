import type { IProjectedClearanceTriangle } from "./IProjectedClearanceTriangle";
import type { ITriangleTree } from "./ITriangleTree";

/*
 * Build a balanced index over projected triangles by widest-axis median. Eight
 * triangles per leaf is a traversal cost choice, never a geometry sample count:
 * every leaf triangle still receives its own inclusive bounds test. Halved
 * spans and quarter-coordinate centre differences keep ordering arithmetic
 * finite even when the full coordinate range would overflow.
 */
export function triangleTree(
  list: IProjectedClearanceTriangle[],
): ITriangleTree | null {
  if (list.length === 0) return null;
  const bounds: number[] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const triangle of list)
    for (let axis: number = 0; axis < 2; axis++) {
      bounds[axis] = Math.min(bounds[axis]!, triangle.bounds[axis]!);
      bounds[axis + 2] = Math.max(
        bounds[axis + 2]!,
        triangle.bounds[axis + 2]!,
      );
    }
  if (list.length <= 8) return { type: "leaf", bounds, triangles: list };
  const axis: number =
    bounds[2]! / 2 - bounds[0]! / 2 >= bounds[3]! / 2 - bounds[1]! / 2 ? 0 : 1;
  const ordered: IProjectedClearanceTriangle[] = [...list].sort(
    (a: IProjectedClearanceTriangle, b: IProjectedClearanceTriangle): number =>
      a.bounds[axis]! / 4 +
      a.bounds[axis + 2]! / 4 -
      (b.bounds[axis]! / 4 + b.bounds[axis + 2]! / 4),
  );
  const middle: number = Math.floor(ordered.length / 2);
  // Both nonempty children follow from length > 8 and the interior median.
  return {
    type: "branch",
    bounds,
    children: [
      triangleTree(ordered.slice(0, middle))!,
      triangleTree(ordered.slice(middle))!,
    ],
  };
}
