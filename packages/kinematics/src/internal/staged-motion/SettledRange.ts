import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieCoordinateReference } from "@automovie/interface";

/** Gives the least and the greatest value of a coordinate. */
export type SettledRange = (
  coordinate: IAutoMovieCoordinateReference,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
) => readonly [least: number, most: number] | null;
