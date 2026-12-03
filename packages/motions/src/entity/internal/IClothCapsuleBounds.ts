import type { IAutoMoviePhysicalShapeBounds } from "@automovie/interface";

/** Bounds of one prop placement and one completed cloth state. */
export interface IClothCapsuleBounds {
  readonly capsule: IAutoMoviePhysicalShapeBounds.IResult;
  readonly cloth: IAutoMoviePhysicalShapeBounds.IResult;
}
