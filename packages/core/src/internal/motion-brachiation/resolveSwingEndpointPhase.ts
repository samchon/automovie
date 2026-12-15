import { AutoMovieCoreEllipticFunctions } from "../../math/calculus/AutoMovieCoreEllipticFunctions";
import { AutoMovieCoreMath } from "../../math/algebra/AutoMovieCoreMath";
import { FILM_REFINEMENT } from "../film-tolerance/FILM_REFINEMENT";
import { FILM_REFINEMENT_ANGLE } from "../film-tolerance/FILM_REFINEMENT_ANGLE";

/** Find the endpoint phase for a swing with nonzero tangent speed. */
export function resolveSwingEndpointPhase(
  arm: number,
  parameter: number,
  target: number,
  jacobi: (u: number) => AutoMovieCoreEllipticFunctions.IJacobi,
): number {
  // The incomplete elliptic integral of the first kind is bounded by its
  // amplitude times the integrand at the endpoint, and by the complete integral.
  const high: number = Math.min(
    AutoMovieCoreEllipticFunctions.firstKind(1 - parameter),
    Math.asin(target) / Math.sqrt(1 - parameter * target * target),
  );
  const bracket: AutoMovieCoreMath.IBracketedCrossingResult =
    AutoMovieCoreMath.bracketedCrossing({
      f: (u: number): number => jacobi(u).sn - target,
      past: (residual: number): boolean => residual >= 0,
      low: 0,
      high,
      // The angle derivative with respect to this phase is at most two.
      tolerance:
        Math.min(
          FILM_REFINEMENT / arm,
          FILM_REFINEMENT_ANGLE * (Math.PI / 180),
        ) / 2,
    });
  return (bracket.low + bracket.high) / 2;
}
