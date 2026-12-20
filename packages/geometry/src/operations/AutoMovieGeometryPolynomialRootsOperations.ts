import { interiorQuadraticRoots as internalInteriorQuadraticRoots } from "../internal/polynomial-roots/interiorQuadraticRoots";
import { quadraticRoots as internalQuadraticRoots } from "../internal/polynomial-roots/quadraticRoots";

/** Shared polynomial roots operations. */
export namespace AutoMovieGeometryPolynomialRootsOperations {
  export const interiorQuadraticRoots = internalInteriorQuadraticRoots;
  export const quadraticRoots = internalQuadraticRoots;
}
