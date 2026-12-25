import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieLoftSurfaceJet } from "../../../geometry/loft/IAutoMovieLoftSurfaceJet";
import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";
import { hypotBinary64 } from "../../binary64/binary64Operations";

/**
 * Unit normal `P_t × P_s` of a jet, or `null` when its length is at most 1e-12.
 */
export function normal(
  jet: IAutoMovieLoftSurfaceJet,
): AutoMovieVector3Tuple | null {
  const n: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(
    jet.t,
    jet.s,
  );
  const l: number = hypotBinary64(n[0], n[1], n[2]);
  return Number.isFinite(l) && l > 1e-12 ? [n[0] / l, n[1] / l, n[2] / l] : null;
}
