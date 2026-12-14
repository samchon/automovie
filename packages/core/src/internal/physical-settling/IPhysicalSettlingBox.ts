import type { IAutoMoviePhysicalShapeBounds } from "@automovie/interface";

/** One collider's world bounds with its scene body index, -1 when the binding names none. */
export interface IPhysicalSettlingBox {
  /** The owning body index, or -1. */
  owner: number;

  /** The collider's world bounds. */
  box: IAutoMoviePhysicalShapeBounds.IResult;
}
