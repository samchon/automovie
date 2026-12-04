import type {
  AutoMovieBernsteinGrid64,
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { AutoMovieEngineBernsteinAlgebra64 } from "./AutoMovieEngineBernsteinAlgebra64";

/**
 * Longitudinal Bernstein grids: four-row Hermite construction from endpoint
 * paths and complete derivative paths, outer-parameter evaluation and
 * outer-parameter differentiation.
 *
 * The inner (cross-path) coefficients of every row survive each operation, so
 * a grid value or derivative is a complete polynomial path rather than sparse
 * samples.
 */
export namespace AutoMovieEngineBernsteinGrid64 {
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
    const degree: number =
        Math.max(a.length, b.length, da.length, db.length) - 1,
      aa: AutoMovieBernsteinPolynomial64 = AutoMovieEngineBernsteinAlgebra64.elevate(
        a,
        degree,
      ),
      bb: AutoMovieBernsteinPolynomial64 = AutoMovieEngineBernsteinAlgebra64.elevate(
        b,
        degree,
      );
    return [
      aa,
      AutoMovieEngineBernsteinAlgebra64.add(
        aa,
        AutoMovieEngineBernsteinAlgebra64.elevate(da, degree),
        length / 3,
      ),
      AutoMovieEngineBernsteinAlgebra64.add(
        bb,
        AutoMovieEngineBernsteinAlgebra64.elevate(db, degree),
        -length / 3,
      ),
      bb,
    ];
  }
  /**
   * Evaluate the outer grid parameter while retaining the complete cross-path
   * coefficients.
   */
  export function gridValue(
    g: AutoMovieBernsteinGrid64,
    t: number,
  ): AutoMovieBernsteinPolynomial64 {
    return g[0]!.map(
      (_: AutoMovieVector3Tuple, i: number): AutoMovieVector3Tuple =>
        AutoMovieEngineBernsteinAlgebra64.value(
          g.map(
            (p: AutoMovieBernsteinPolynomial64): AutoMovieVector3Tuple => p[i]!,
          ),
          t,
        ),
    );
  }
  /** Differentiate the outer grid parameter using the supplied physical scale. */
  export function gridTangent(
    g: AutoMovieBernsteinGrid64,
    scale: number = 1,
  ): AutoMovieBernsteinGrid64 {
    return g
      .slice(1)
      .map(
        (
          p: AutoMovieBernsteinPolynomial64,
          i: number,
        ): AutoMovieBernsteinPolynomial64 =>
          AutoMovieEngineBernsteinAlgebra64.scale(AutoMovieEngineBernsteinAlgebra64.add(p, g[i]!, -1), (g.length - 1) * scale),
      );
  }
}
