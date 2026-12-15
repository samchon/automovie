import type { AutoMovieHumanF1ProjectionConstraint } from "../../../generation/f1/AutoMovieHumanF1ProjectionConstraint";
import { HUMAN_F1_PROJECTION_CONSTRAINT_PARAMS } from "../f1/HUMAN_F1_PROJECTION_CONSTRAINT_PARAMS";
import type { IHumanProjectionConstraintParams } from "../projection-constraint/IHumanProjectionConstraintParams";
import { solveHumanProjectionConstraint } from "../projection-constraint/solveHumanProjectionConstraint";

/**
 * Resolve one locked-field projection request for F1 by delegating to
 * `solveHumanProjectionConstraint` with `HUMAN_F1_PROJECTION_CONSTRAINT_PARAMS`.
 */
export function humanF1ProjectionConstraintSolve(
  base: number,
  target: number,
  tolerance: number,
  read: (
    projection: number,
  ) => AutoMovieHumanF1ProjectionConstraint.ISolveReadResult,
  params: IHumanProjectionConstraintParams = HUMAN_F1_PROJECTION_CONSTRAINT_PARAMS,
): AutoMovieHumanF1ProjectionConstraint.ISolveResult {
  return solveHumanProjectionConstraint(base, target, tolerance, read, params);
}
