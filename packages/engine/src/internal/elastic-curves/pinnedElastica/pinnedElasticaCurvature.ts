import { AutoMovieEngineEllipticFunctions } from "../../../math/AutoMovieEngineEllipticFunctions";

/**
 * The greatest curvature, at the middle.
 * Parameter m: The parameter.
 * Parameter length: The arc, metres.
 * Returns: `κ`, per metre.
 */
export function pinnedElasticaCurvature(m: number, length: number): number {
  return (
    (4 * Math.sqrt(m) * AutoMovieEngineEllipticFunctions.firstKind(1 - m)) /
    length
  );
}
