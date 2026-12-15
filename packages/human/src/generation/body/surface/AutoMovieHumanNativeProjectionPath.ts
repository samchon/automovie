import type {
  IAutoMovieHumanNativeProjectionPath,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanNativeProjectionPathPrepare } from "../../../internal/attachment/native-projection-path/humanNativeProjectionPathPrepare";

/**
 * A part's projection as one uniform axial scale of its whole material path
 * about a declared origin.
 *
 * The caller supplies its known straight, constant-frame skin axis; finite
 * consistency readings do not prove straightness of an arbitrary callback.
 * Scalar outlines, cap parameters, material addresses and skeleton frames are
 * not changed by this owner: the section at material station s is placed where
 * the original axis puts station c + lambda (s - c). On a straight constant
 * frame that map moves every section along the axis by (lambda - 1)(s - c) and
 * keeps its outline values, so the part's side profile, cap included, is the
 * affine image (x, r) -> (c + lambda (x - c), r) of the original. A positive
 * affine map keeps the sign of every curvature, so the projected outline has
 * exactly the original's convex and concave runs and inflections (basis: affine
 * invariance of the sign of the planar curvature x'y'' - y'x'', which scales by
 * lambda > 0).
 *
 * The earlier law re-parameterized only the stretch past the rail, with slope
 * one at both ends and a faster middle; its varying slope added two inflections
 * to every convex outline. That law is retired.
 */
export namespace AutoMovieHumanNativeProjectionPath {
  /**
   * Own the original endpoint world metric for one reader lifetime. The native
   * descriptor determines T, L=T-R and the actual axis2; no caller supplies a
   * replacement calibration number. Two Point0 and three station2 attempts are
   * counted at their actual calls. Inputs remain borrowed immutable.
   *
   * @param original Actual original bank descriptor with a native top cap.
   * @param rail Fixed original material rail R, inside that source domain, mm.
   * @returns The one measured D0 and a closure bound to that original identity.
   * @throws An unavailable/malformed original, nonpositive metric or foreign
   *   source.
   */
  export function prepare(
    original: IAutoMovieViewPart,
    rail: number,
  ): IAutoMovieHumanNativeProjectionPath.IProjectionOwner {
    return humanNativeProjectionPathPrepare(original, rail);
  }
}
