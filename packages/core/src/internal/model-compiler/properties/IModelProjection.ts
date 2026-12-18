import type { IAutoMoviePhysicalShapeNearest } from "@automovie/interface";

/** A solid's nearest surface point, all in the solid's frame. */
export type IModelProjection = Pick<
  IAutoMoviePhysicalShapeNearest.IResult,
  "distance" | "point" | "normal"
>;
