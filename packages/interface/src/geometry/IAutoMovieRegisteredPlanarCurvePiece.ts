import type { IAutoMovieRegisteredPlanarCurvePieceConic } from "./IAutoMovieRegisteredPlanarCurvePieceConic";
import type { IAutoMovieRegisteredPlanarCurvePiecePolynomial } from "./IAutoMovieRegisteredPlanarCurvePiecePolynomial";

/**
 * Read a planar curve from saved polynomial or bitangent conic coefficients.
 *
 * Both variants register a source interval `[a, b]`. The polynomial maps a
 * source parameter `t` to `u = (t - a) / (b - a)`. The conic uses its own
 * normalized parameter `u`, which can travel along the interval at a different
 * speed.
 */
export type IAutoMovieRegisteredPlanarCurvePiece =
  | IAutoMovieRegisteredPlanarCurvePiecePolynomial
  | IAutoMovieRegisteredPlanarCurvePieceConic;
