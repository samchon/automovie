import type {
  IAutoMovieConstraintValidation,
  IAutoMovieMeshTopologyValidationProps,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

import { AutoMovieCoreViolationCollector } from "../validation-diagnostics/AutoMovieCoreViolationCollector";
import { appendMeshTopology } from "./appendMeshTopology";

/**
 * Run shared welded topology checks with caller-selected closedness policy
 * and return canonical validation.
 */
export function validateMeshTopology(
  props: IAutoMovieMeshTopologyValidationProps,
): IAutoMovieConstraintValidation {
  const collector: IAutoMovieViolationCollector = new AutoMovieCoreViolationCollector();
  appendMeshTopology(
    props.mesh,
    props.path ?? "$input",
    collector,
    props.expectClosed ?? false,
  );
  return collector.toValidation();
}
