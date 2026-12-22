import type { AutoMovieVector2Tuple } from "../primitive/AutoMovieVector2Tuple";

/** Polynomial Bernstein coefficients with affine source registration. */
export interface IAutoMovieRegisteredPlanarCurvePiecePolynomial {
  /** Selects polynomial evaluation. */
  kind: "polynomial";

  /** Number of Bernstein controls minus one. */
  degree: 3 | 4 | 5;

  /** Ordered source interval in the source callback's parameter unit. */
  domain: readonly [number, number];

  /** `degree + 1` Bernstein controls in source-plane millimetres. */
  controls: readonly Readonly<AutoMovieVector2Tuple>[];

  /** Largest observed fitting or held-out sample discrepancy in millimetres. */
  maximumSampleErrorMm: number;
}
