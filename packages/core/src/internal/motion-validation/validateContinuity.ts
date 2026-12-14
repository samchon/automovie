import type {
  IAutoMovieConstraintValidation,
  IAutoMovieContinuityTolerances,
  IAutoMovieValidateContinuity,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

import { AutoMovieCoreViolationCollector } from "../validation-diagnostics/AutoMovieCoreViolationCollector";
import { compareContinuityBoundary } from "./compareContinuityBoundary";
import { readContinuityTolerances } from "./readContinuityTolerances";

/**
 * Compare every prior-end actor to the incoming opening for missing presence,
 * Euclidean drift, facing angle and persistent mount changes.
 */
export function validateContinuity(
  props: IAutoMovieValidateContinuity.IProps,
): IAutoMovieConstraintValidation {
  const collector: IAutoMovieViolationCollector =
    new AutoMovieCoreViolationCollector();
  const tolerances: IAutoMovieContinuityTolerances | null =
    readContinuityTolerances(
      props.positionTolerance,
      props.facingToleranceDeg,
      "$input",
      collector,
    );
  if (tolerances === null) return collector.toValidation();
  compareContinuityBoundary(
    props.previous,
    props.opening,
    "$input",
    tolerances,
    collector,
  );
  return collector.toValidation();
}
