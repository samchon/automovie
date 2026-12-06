import type { IAutoMovieVector3 } from "@automovie/interface";

import {
  prepareSolveHullSegment,
} from "../convex-hull/physical-hull/prepareSolveHullSegment";
import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";

export function preparePhysicalHullSegment(
  points: readonly IAutoMovieVector3[],
): (a: IAutoMovieVector3, b: IAutoMovieVector3) => number {
  /*
   * The parameter of the deepest point of a segment inside a convex hull of a
   * point set, searching its hull afresh (see `physicalHullFacesSegment`).
   * @param points The hull's shape-local points, metres, spanning a volume.
   * @param a The segment's start, at parameter 0, in the same frame.
   * @param b Its end, at parameter 1.
   * @returns The parameter in [0, 1].
   * When the points span no volume.
   */
  return prepareSolveHullSegment(
    buildPhysicalHullFaces(points),
  );
}
