import type {
  IAutoMovieOrientedPlane,
  IAutoMovieRegionTriangulation,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One mesh ring: its plane, spine distance and canonical layout. */
export interface ISweepMeshRing {
  frame: IAutoMovieOrientedPlane;
  along: number;
  winding: number[];
  plan: Omit<IAutoMovieRegionTriangulation, "triangles">;
  points: IAutoMovieVector3[];
}
