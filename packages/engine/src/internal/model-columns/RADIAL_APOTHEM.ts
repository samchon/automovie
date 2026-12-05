import { AutoMovieEnginePrimitiveRadialSegments } from "../../geometry/AutoMovieEnginePrimitiveRadialSegments";

/**
 * Apothem of the tessellator's unit radial polygon: the distance from its
 * centre to each side, cos(π / segments).
 */
export const RADIAL_APOTHEM: number = Math.cos(
  Math.PI / AutoMovieEnginePrimitiveRadialSegments,
);
