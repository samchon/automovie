import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";
import { physicalHullFacesErode } from "./physicalHullFacesErode";

export function preparePhysicalHullErode(
  points: readonly IAutoMovieVector3[],
): (depth: number) => IAutoMovieVector3[] {
  /*
   * The vertices of a convex hull of a point set shrunk inward by a depth,
   * searching its hull afresh (see `physicalHullFacesErode`).
   * @param points The hull's shape-local points, metres, spanning a volume.
   * @param depth The inward offset, metres; below the hull's `depth` about its
   * centre, so the eroded solid keeps a volume.
   * @returns The eroded solid's vertices in the points' frame.
   * When the depth leaves no volume.
   */
  const hull: IAutoMoviePhysicalHullFaces.IHull =
    buildPhysicalHullFaces(points);
  return (depth: number): IAutoMovieVector3[] =>
    physicalHullFacesErode(hull, depth);
}
