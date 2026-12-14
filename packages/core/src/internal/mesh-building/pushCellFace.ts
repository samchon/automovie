import type { IAutoMovieTessellation } from "@automovie/interface";

/*
 * Append one outward face of an axis-aligned cell, wound counter-clockwise seen
 * from outside.
 *
 * The two in-plane axes are taken in the cyclic order after the face's own
 * axis, so the corner cycle's right-hand normal is the face's outward normal by
 * construction rather than by a corner table kept in step with it.
 *
 * Borrow the admitted cell extremes and append four corners/normals plus two
 * triangles to the caller's tessellation. Constant per-face scratch arrays are
 * released immediately; only appended buffers survive, with no cached face or
 * wall-specific case.
 */
export function pushCellFace(
  target: IAutoMovieTessellation,
  min: readonly [number, number, number],
  max: readonly [number, number, number],
  axis: 0 | 1 | 2,
  outward: 1 | -1,
): void {
  const u: number = (axis + 1) % 3;
  const v: number = (axis + 2) % 3;
  const plane: number = outward === 1 ? max[axis] : min[axis];
  const corners: ReadonlyArray<readonly [number, number]> =
    outward === 1
      ? [
          [min[u]!, min[v]!],
          [max[u]!, min[v]!],
          [max[u]!, max[v]!],
          [min[u]!, max[v]!],
        ]
      : [
          [min[u]!, min[v]!],
          [min[u]!, max[v]!],
          [max[u]!, max[v]!],
          [max[u]!, min[v]!],
        ];
  const normal: number[] = [0, 0, 0];
  normal[axis] = outward;
  const base: number = target.positions.length / 3;
  for (const [alongU, alongV] of corners) {
    const point: number[] = [0, 0, 0];
    point[axis] = plane;
    point[u] = alongU;
    point[v] = alongV;
    target.positions.push(point[0]!, point[1]!, point[2]!);
    target.normals.push(normal[0]!, normal[1]!, normal[2]!);
  }
  target.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
}
