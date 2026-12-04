import type { IAutoMoviePhysicalHullNearest, IAutoMovieVector3 } from "@automovie/interface";

import { buildPhysicalHullFaces } from "./buildPhysicalHullFaces";
import { prepareReadPhysicalHullFacesPoint } from "./prepareReadPhysicalHullFacesPoint";

/*
 * The scalar signature: the signed distance alone.
 */
export function prepareReadPhysicalHullPoint(
  points: readonly IAutoMovieVector3[],
  details: false,
): (p: IAutoMovieVector3) => number;

/*
 * Shared proximity computation, including the original full and scalar results.
 */
export function prepareReadPhysicalHullPoint(
  points: readonly IAutoMovieVector3[],
  details: boolean,
): (p: IAutoMovieVector3) => IAutoMoviePhysicalHullNearest.IResult | number;

/*
 * Compute the original nearest hull point or signed distance of a point set,
 * its hull built once.
 */
export function prepareReadPhysicalHullPoint(
  points: readonly IAutoMovieVector3[],
  details: boolean,
): (p: IAutoMovieVector3) => IAutoMoviePhysicalHullNearest.IResult | number {
  return prepareReadPhysicalHullFacesPoint(
    buildPhysicalHullFaces(points),
    details,
  );
}
