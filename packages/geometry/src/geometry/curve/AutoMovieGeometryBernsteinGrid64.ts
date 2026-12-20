import type {
  AutoMovieBernsteinGrid64,
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { differentiateBernsteinGrid } from "../../internal/bernstein-polynomials/differentiateBernsteinGrid";
import { evaluateBernsteinGrid } from "../../internal/bernstein-polynomials/evaluateBernsteinGrid";
import { prepareBernsteinHermiteGrid } from "../../internal/bernstein-polynomials/prepareBernsteinHermiteGrid";

/**
 * Longitudinal Bernstein grids: four-row Hermite construction from endpoint
 * paths and complete derivative paths, outer-parameter evaluation and
 * outer-parameter differentiation.
 *
 * The inner (cross-path) coefficients of every row survive each operation, so
 * a grid value or derivative is a complete polynomial path rather than sparse
 * samples.
 */
export namespace AutoMovieGeometryBernsteinGrid64 {
  /**
   * Build four longitudinal rows from endpoint curves and full derivatives over
   * a physical chart length.
   */
  export function hermite(
    a: readonly AutoMovieVector3Tuple[],
    b: readonly AutoMovieVector3Tuple[],
    da: readonly AutoMovieVector3Tuple[],
    db: readonly AutoMovieVector3Tuple[],
    length: number,
  ): AutoMovieBernsteinGrid64 {
    return prepareBernsteinHermiteGrid(a, b, da, db, length);
  }
  /**
   * Evaluate the outer grid parameter while retaining the complete cross-path
   * coefficients.
   */
  export function gridValue(
    g: AutoMovieBernsteinGrid64,
    t: number,
  ): AutoMovieBernsteinPolynomial64 {
    return evaluateBernsteinGrid(g, t);
  }
  /** Differentiate the outer grid parameter using the supplied physical scale. */
  export function gridTangent(
    g: AutoMovieBernsteinGrid64,
    scale: number = 1,
  ): AutoMovieBernsteinGrid64 {
    return differentiateBernsteinGrid(g, scale);
  }
}
