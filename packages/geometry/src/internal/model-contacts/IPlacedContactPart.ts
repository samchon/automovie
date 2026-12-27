import type {
  IAutoMovieMesh,
  IAutoMovieMeshWinding,
} from "@automovie/interface";

import type { AutoMovieGeometryMeshCrossingQuery } from "../../geometry/intersection/AutoMovieGeometryMeshCrossingQuery";
import type { IMeshGapSurface } from "../mesh-separation/IMeshGapSurface";

/*
 * One part in the model frame with what every pair reads of it: its box, its
 * triangle centroids and areas, its whole area, its surface prepared for the
 * gap, and its winding query, built on first use and kept for the part's other
 * pairs.
 */
export interface IPlacedContactPart {
  /*
   * The part's id.
   */
  id: string;

  /*
   * The part's mesh in the model frame.
   */
  mesh: IAutoMovieMesh;

  /*
   * The least corner of the part's box, metres in the model frame.
   */
  low: number[];

  /*
   * The greatest corner of the part's box, metres in the model frame.
   */
  high: number[];

  /*
   * Each triangle's centroid, in triangle order.
   */
  centroids: number[][];

  /*
   * Each triangle's area, square metres, in triangle order.
   */
  areas: number[];

  /*
   * The sum of `areas`, summed in triangle order.
   */
  area: number;

  /*
   * The surface prepared for `measureMeshGap`.
   */
  surface: IMeshGapSurface;

  /** One snapshot for both directions of all overlapping pairs. */
  crossing: () => AutoMovieGeometryMeshCrossingQuery;

  /*
   * The part's winding query, built on its first call and then reused.
   */
  winding: (
    point: readonly number[],
  ) => Pick<IAutoMovieMeshWinding, "inside" | "surface">;
}
