import type { AutoMovieCoreEllipticFunctions } from "../../../math/calculus/AutoMovieCoreEllipticFunctions";
import { firstKind } from "../../special-functions/ellipticIntegrals/firstKind";
import { prepareJacobi } from "../../special-functions/ellipticIntegrals/prepareJacobi";

/**
 * Prepare the tangent's angle from the chord along the arc.
 * Parameter m: The parameter.
 * Returns: A reader of `θ`, radians, toward the bow, at the ratio of the arc
 * from the first end over the whole, 0 to 1.
 */
export function preparePinnedElasticaSlope(
  m: number,
): (ratio: number) => number {
  if (m === 0) return (): number => 0;
  const K: number = firstKind(1 - m);
  const k: number = Math.sqrt(m);
  const jacobi: (u: number) => AutoMovieCoreEllipticFunctions.IJacobi =
    prepareJacobi(m);
  return (ratio: number): number =>
    2 * Math.asin(k * jacobi(K * (1 - 2 * ratio)).sn);
}
