import { AutoMovieEngineBernsteinAlgebra64 as A } from "./AutoMovieEngineBernsteinAlgebra64";
import { AutoMovieEngineBernsteinGrid64 as G } from "./AutoMovieEngineBernsteinGrid64";
import { AutoMovieEngineBernsteinRational64 as L } from "./AutoMovieEngineBernsteinRational64";
import { AutoMovieEngineBernsteinSubdivision64 as S } from "./AutoMovieEngineBernsteinSubdivision64";
import type {
  AutoMovieBernsteinGrid64 as BernsteinGrid,
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
  IAutoMovieRationalBernsteinScalar64,
  IAutoMovieRationalBernsteinVector64,
} from "@automovie/interface";

/**
 * Preserves the existing binary64 Bernstein namespace while responsibility
 * owners implement its operations. All five structural types and twenty-five
 * function names remain available, including the thirteen subdivision, grid and
 * quotient functions previously implemented directly in this namespace.
 * Function values are direct aliases; their coefficients, domains, errors and
 * arithmetic are unchanged. Internal owners depend on the algebra
 * implementation rather than this facade, preventing import cycles.
 */
export namespace AutoMovieEngineBernstein64 {

}
