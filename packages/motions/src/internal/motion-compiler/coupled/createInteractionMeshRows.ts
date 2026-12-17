import { AutoMovieCoreMath, AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IMotionGroupTerm } from "./IMotionGroupTerm";

/**
 * State how points lie among each other as the Laplacian coordinates of their
 * interaction mesh.
 *
 * The mesh is the points' Delaunay tetrahedralization (Ho, Komura and Tai 2010,
 * "Spatial relationship preserving character motion adaptation",
 * https://doi.org/10.1145/1778765.1778770). A point's coordinate is its offset
 * from the even mean of its neighbours, and a point without any keeps none
 * (`create_interaction_mesh`, `get_adjacency_list` and
 * `calculate_laplacian_coordinates` with `uniform_weight`, amazon-far/holosoma
 * 7dc2568, `holosoma_retargeting/src/utils.py`).
 *
 * @param points Each point's link and its place in the reference.
 * @returns One sum for each point with neighbours.
 */
export function createInteractionMeshRows(
  points: readonly IInteractionMeshPoint[],
): readonly IMotionGroupTerm.IPointRow[] {
  const places: readonly IAutoMovieVector3[] = points.map(
    ({ place }: IInteractionMeshPoint): IAutoMovieVector3 => place,
  );
  return AutoMovieCoreMath.delaunayNeighbours(
    AutoMovieCoreMath.tetrahedralizeDelaunay(places),
    places.length,
  ).flatMap(
    (
      neighbours: readonly number[],
      own: number,
    ): IMotionGroupTerm.IPointRow[] => {
      if (neighbours.length === 0) return [];
      const share: number = 1 / neighbours.length;
      return [
        {
          entries: [
            { member: points[own]!.member, link: points[own]!.link, weight: 1 },
            ...neighbours.map((other: number) => ({
              member: points[other]!.member,
              link: points[other]!.link,
              weight: -share,
            })),
          ],
          target: AutoMovieCoreVector3.subtract(
            places[own]!,
            AutoMovieCoreVector3.scale(
              neighbours.reduce(
                (sum: IAutoMovieVector3, other: number): IAutoMovieVector3 =>
                  AutoMovieCoreVector3.add(sum, places[other]!),
                { x: 0, y: 0, z: 0 },
              ),
              share,
            ),
          ),
        },
      ];
    },
  );
}

/** A link's origin and where it lies in the reference. */
export interface IInteractionMeshPoint {
  /** The member, by its index in the group. */
  readonly member: number;

  /** The link. */
  readonly link: string;

  /** The origin's place in the reference, metres. */
  readonly place: IAutoMovieVector3;
}
