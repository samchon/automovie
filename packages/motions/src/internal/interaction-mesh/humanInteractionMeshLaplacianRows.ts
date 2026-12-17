import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanInteractionMesh,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { HumanInteractionMeshLaplacianRow } from "./HumanInteractionMeshLaplacianRow";
import type { IHumanInteractionMeshLaplacianEntry } from "./IHumanInteractionMeshLaplacianEntry";

/**
 * Build the deformation rows on the reference geometry.
 *
 * @param reference The reference points, metres.
 * @param neighbours The Delaunay neighbours of each point.
 * @param bones The edges whose lengths the adaptation constrains.
 * @returns One Laplacian row per point; an isolated point has an empty row.
 */
export function humanInteractionMeshLaplacianRows(
  reference: readonly IAutoMovieVector3[],
  neighbours: readonly (readonly number[])[],
  bones: readonly IAutoMovieMotionHumanInteractionMesh.IBone[],
): HumanInteractionMeshLaplacianRow[] {
  return neighbours.map((
    around: readonly number[],
    i: number,
  ): HumanInteractionMeshLaplacianRow => {
    const kept: number[] = around.filter((j: number): boolean =>
      bones.every(
        ({ from, to }: IAutoMovieMotionHumanInteractionMesh.IBone): boolean =>
          (from !== i || to !== j) && (from !== j || to !== i),
      ),
    );
    if (kept.length === 0) return [];
    const distances: number[] = kept.map((j: number): number =>
      AutoMovieCoreVector3.length(
        AutoMovieCoreVector3.subtract(reference[i]!, reference[j]!),
      ),
    );
    const closest: number = Math.min(...distances);
    const weights: number[] = distances.map((distance: number): number =>
      closest === 0 ? (distance === 0 ? 1 : 0) : closest / distance,
    );
    const sum: number = weights.reduce(
      (total: number, weight: number): number => total + weight,
      0,
    );
    return [
      { point: i, value: 1 },
      ...kept.map(
        (j: number, k: number): IHumanInteractionMeshLaplacianEntry => ({
          point: j,
          value: -weights[k]! / sum,
        }),
      ),
    ];
  });
}
