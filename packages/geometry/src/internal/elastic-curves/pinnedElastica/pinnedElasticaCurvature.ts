import { firstKind } from "../../special-functions/ellipticIntegrals/firstKind";

/**
 * The greatest curvature, at the middle.
 * Parameter m: The parameter.
 * Parameter length: Positive arc length in metres.
 * Returns: `κ`, per metre.
 */
export function pinnedElasticaCurvature(m: number, length: number): number {
  if (length <= 0)
    throw new RangeError("A pinned elastica requires a positive arc length.");
  if (m === 0) return 0;
  return (4 * Math.sqrt(m) * firstKind(1 - m)) / length;
}
