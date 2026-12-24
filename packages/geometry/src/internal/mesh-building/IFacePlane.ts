import type { IAutoMovieVector3 } from "@automovie/interface";

/** The plane of one authored face and how well its corners state it. */
export interface IFacePlane {
  /** Unit normal, counter-clockwise corners seen from its tip. */
  readonly normal: IAutoMovieVector3;

  /** Rounding of one corner coordinate in metres. */
  readonly rounding: number;

  /** Angle in radians by which that rounding can turn the normal. */
  readonly tilt: number;
}
