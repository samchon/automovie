import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

/** The value of a coordinate, or its derivative by one unknown. */
export type GarmentCoordinateReader = (
  coordinate: IAutoMovieGarmentDeclaration.Coordinate,
) => number;
