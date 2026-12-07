import type {
  IAutoMoviePhysicalHullNearest,
  IAutoMovieVector3,
} from "@automovie/interface";

import { buildPhysicalHullFaces } from "./buildPhysicalHullFaces";
import { prepareReadPhysicalHullFacesPoint } from "./prepareReadPhysicalHullFacesPoint";

/** Scalar signature: the signed distance alone. */
export function prepareReadPhysicalHullPoint(
  points: readonly IAutoMovieVector3[],
  details: false,
): (p: IAutoMovieVector3) => number;

/** Shared signature returning either the full or the scalar result. */
export function prepareReadPhysicalHullPoint(
  points: readonly IAutoMovieVector3[],
  details: boolean,
): (p: IAutoMovieVector3) => IAutoMoviePhysicalHullNearest.IResult | number;

/** Prepare a point set's nearest-point reader, its hull built once. */
export function prepareReadPhysicalHullPoint(
  points: readonly IAutoMovieVector3[],
  details: boolean,
): (p: IAutoMovieVector3) => IAutoMoviePhysicalHullNearest.IResult | number {
  return prepareReadPhysicalHullFacesPoint(
    buildPhysicalHullFaces(points),
    details,
  );
}
