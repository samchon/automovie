import type { IAutoMovieSubdivisionVertexMask } from "@automovie/interface";

/*
 * The unblended mask of the rule the sharpness selects.
 */
export function ruleMask(
  sharpness: readonly number[],
  faceCount: number,
  sharp: number,
): IAutoMovieSubdivisionVertexMask {
  const edges: number[] = new Array<number>(sharpness.length).fill(0);
  const faces: number[] = new Array<number>(faceCount).fill(0);
  if (sharp <= 1) {
    const n: number = sharpness.length;
    const weight: number = 1 / (n * n);
    edges.fill(weight);
    faces.fill(weight);
    return { vertex: (n - 2) / n, edges, faces };
  }
  if (sharp === 2) {
    sharpness.forEach((s: number, i: number): void => {
      if (s > 0) edges[i] = 1 / 8;
    });
    return { vertex: 3 / 4, edges, faces };
  }
  return { vertex: 1, edges, faces };
}
