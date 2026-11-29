import type { IAutoMovieDiscriminated } from "@automovie/interface";

import type { IAutoMovieArchetypeEnvironmentBuildingPoint } from "./IAutoMovieArchetypeEnvironmentBuildingPoint";

/**
 * A rectangular or polygonal building footprint.
 *
 * Polygon vertex and hole order is preserved as authored; rings omit a repeated
 * closing point.
 */
export type IAutoMovieArchetypeEnvironmentBuildingFootprint =
  | IAutoMovieDiscriminated<"rectangle", IRectangleFootprint>
  | IAutoMovieDiscriminated<"polygon", IPolygonFootprint>;

/** A rectangle given by its lower-left corner and its size. */
interface IRectangleFootprint {
  /** Not admitted: a rectangle has no vertex list. */
  readonly vertices?: never;

  /** Not admitted: a rectangle has no holes. */
  readonly holes?: never;

  /** Local X coordinate of the lower-left plan corner, in metres. */
  readonly x: number;

  /** Local Z coordinate of the lower-left plan corner, in metres. */
  readonly z: number;

  /** Footprint width along local +X, in metres. */
  readonly width: number;

  /** Footprint depth along local +Z, in metres. */
  readonly depth: number;
}

/** A polygon given by its outer contour and optional holes. */
interface IPolygonFootprint {
  /** Not admitted: the vertices place a polygon. */
  readonly x?: never;

  /** Not admitted: the vertices place a polygon. */
  readonly z?: never;

  /** Not admitted: the vertices size a polygon. */
  readonly width?: never;

  /** Not admitted: the vertices size a polygon. */
  readonly depth?: never;

  /** Ordered outer contour in local XZ metres; do not repeat the first point. */
  readonly vertices: readonly IAutoMovieArchetypeEnvironmentBuildingPoint[];

  /** Ordered interior contours, each strictly within the outer contour. */
  readonly holes?: readonly (readonly IAutoMovieArchetypeEnvironmentBuildingPoint[])[];
}
