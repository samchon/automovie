import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieSampleProceduralSurface } from "./IAutoMovieSampleProceduralSurface";

/** A sample of a surface that has no `piece`. */
export interface IAutoMovieSampleProceduralSurfaceObject {
  /** Discriminant of the object-space sample. */
  type: "object";

  /** The admitted surface. */
  surface: IAutoMovieSampleProceduralSurface.IObjectSurface;

  /** Object-space bind-pose position in metres, finite. */
  point: IAutoMovieVector3;
}
