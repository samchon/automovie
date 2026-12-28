import type { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type { IAutoMovieCoordinateReference } from "@automovie/interface";

/** Gives the least and the greatest value of a coordinate. */
export type SettledRange = (
  coordinate: IAutoMovieCoordinateReference,
  segments: Reading.ReadingPath,
) => readonly [least: number, most: number] | null;
