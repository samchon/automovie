import type { IAutoMovieSubdivisionVertexMask } from "@automovie/interface";

import { subdivisionEdgeSmoothness } from "../subdivision-refinement/subdivisionEdgeSmoothness";
import { subdivisionVertexMask } from "../subdivision-refinement/subdivisionVertexMask";
import type { SubdivisionRingPoints } from "./SubdivisionRingPoints";

/* Bind the ring's topology and sharpness rules before reading coordinates. */
export function prepareSubdivisionRingStep(
  sharpness: readonly number[],
  faceCount: number,
): (ring: SubdivisionRingPoints) => SubdivisionRingPoints {
  const edgeCount: number = sharpness.length;
  const edgeRules = Array.from({ length: edgeCount }, (_, edge) => {
    const smooth: number = subdivisionEdgeSmoothness(sharpness[edge]!);
    return {
      smooth,
      crease: 1 - smooth,
      previous: (edge + edgeCount - 1) % edgeCount,
    };
  });
  const next: number[] = [];
  for (let face: number = 0; face < faceCount; ++face)
    next.push((face + 1) % edgeCount);
  const mask: IAutoMovieSubdivisionVertexMask = subdivisionVertexMask(
    sharpness,
    faceCount,
  );
  return (ring: SubdivisionRingPoints): SubdivisionRingPoints => {
    const diagonals: number[] = new Array<number>(faceCount * 3);
    for (let i: number = 0; i < faceCount; ++i) {
      const after: number = next[i]!;
      for (let axis: number = 0; axis < 3; ++axis)
        diagonals[i * 3 + axis] =
          (ring.centre[axis]! +
            ring.edges[i * 3 + axis]! +
            ring.diagonals[i * 3 + axis]! +
            ring.edges[after * 3 + axis]!) /
          4;
    }
    const edges: number[] = new Array<number>(edgeCount * 3);
    for (let i: number = 0; i < edgeCount; ++i) {
      const { smooth, crease, previous } = edgeRules[i]!;
      for (let axis: number = 0; axis < 3; ++axis) {
        const ends: number = ring.centre[axis]! + ring.edges[i * 3 + axis]!;
        edges[i * 3 + axis] =
          smooth === 0
            ? ends / 2
            : smooth *
                ((ends +
                  diagonals[previous * 3 + axis]! +
                  diagonals[i * 3 + axis]!) /
                  4) +
              crease * (ends / 2);
      }
    }
    const centre: number[] = [0, 0, 0];
    for (let axis: number = 0; axis < 3; ++axis) {
      let sum: number = mask.vertex * ring.centre[axis]!;
      for (let i: number = 0; i < edgeCount; ++i)
        sum += mask.edges[i]! * ring.edges[i * 3 + axis]!;
      for (let i: number = 0; i < faceCount; ++i)
        sum += mask.faces[i]! * diagonals[i * 3 + axis]!;
      centre[axis] = sum;
    }
    return { centre, edges, diagonals };
  };
}
