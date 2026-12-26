import { AutoMovieGeometryPlanarHull } from "@automovie/geometry";

/**
 * Length of a tape pulled tight round the points of a section, in their unit. It
 * spans the hollows, so it follows the convex hull.
 */
export const tapeHumanPoints: (
  section: readonly (readonly [number, number])[],
) => number = AutoMovieGeometryPlanarHull.preparePerimeter(0, 1);
