import type {
  IAutoMoviePhysicalShapeNearest,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A shape's nearest-point reader, prepared with its segment.
 */
export type IHumanColliderNearer = (
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
) => IAutoMoviePhysicalShapeNearest.IResult;
