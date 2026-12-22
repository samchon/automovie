import { rootsViewPolynomial as internalRootsViewPolynomial } from "../internal/exact-polynomials/rootsViewPolynomial";
import { rootsViewSinPolynomial as internalRootsViewSinPolynomial } from "../internal/exact-polynomials/rootsViewSinPolynomial";

/** Shared exact polynomials operations. */
export namespace AutoMovieGeometryExactPolynomialsOperations {
  export const rootsViewPolynomial = internalRootsViewPolynomial;
  export const rootsViewSinPolynomial = internalRootsViewSinPolynomial;
}
