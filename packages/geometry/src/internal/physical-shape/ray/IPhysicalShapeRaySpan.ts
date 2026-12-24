import type { IAutoMovieVector3 } from "@automovie/interface";

/** The part of a whole line that lies inside a convex solid. */
export interface IPhysicalShapeRaySpan {
  /** Where the line enters, in metres along it; negative behind the start. */
  enter: number;

  /** Where the line leaves, in metres along it. */
  leave: number;

  /** The outward unit normal of the surface at the entry. */
  normal: IAutoMovieVector3;
}
