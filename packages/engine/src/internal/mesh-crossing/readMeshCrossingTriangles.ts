import type { IAutoMovieMeshCrossingTriangle } from "./IAutoMovieMeshCrossingTriangle";

/**
 * Copy each indexed triangle's corners with its exact box and centre.
 *
 * The centre is the half-sum of the box ends, so it stays finite when a box
 * extent overflows.
 */
export function readMeshCrossingTriangles(
  positions: readonly number[],
  indices: readonly number[],
): IAutoMovieMeshCrossingTriangle[] {
  function at(vertex: number): number[] {
    return [
      positions[vertex * 3]!,
      positions[vertex * 3 + 1]!,
      positions[vertex * 3 + 2]!,
    ];
  }
  const triangles: IAutoMovieMeshCrossingTriangle[] = [];
  for (let t: number = 0; t < indices.length; t += 3) {
    const a: number[] = at(indices[t]!);
    const b: number[] = at(indices[t + 1]!);
    const c: number[] = at(indices[t + 2]!);
    const low: number[] = [0, 1, 2].map((axis: number): number =>
      Math.min(a[axis]!, b[axis]!, c[axis]!),
    );
    const high: number[] = [0, 1, 2].map((axis: number): number =>
      Math.max(a[axis]!, b[axis]!, c[axis]!),
    );
    triangles.push({
      ordinal: t / 3,
      corners: [a, b, c],
      low,
      high,
      centre: [0, 1, 2].map(
        (axis: number): number => low[axis]! / 2 + high[axis]! / 2,
      ),
    });
  }
  return triangles;
}
