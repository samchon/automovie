import type {
  IAutoMoviePhysicalHullMass,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hullFacesMass } from "./hullFacesMass";
import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";

export function hullMass(
  points: readonly IAutoMovieVector3[],
): IAutoMoviePhysicalHullMass.IResult {
  /*
   * The volume, centroid and principal inertia of the uniform solid convex hull
   * of a point set, searching its hull afresh (see `physicalHullFacesMass`).
   * @param points Shape-local points, metres, spanning a volume.
   * @returns The volume in cubic metres, the centroid in the points' frame, and
   * the principal moments per unit mass (square metres, ascending) with the
   * rotation from the principal frame to the points' frame.
   * When the points span no volume.
   */
  return hullFacesMass(
    buildPhysicalHullFaces(points),
  );
}
