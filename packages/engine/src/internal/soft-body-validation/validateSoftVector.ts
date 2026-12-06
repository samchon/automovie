import type {
  IAutoMovieVector3,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { validateSoftNumeric } from "./validateSoftNumeric";

/**
 * Validate three authored vector components through the shared scalar range
 * policy.
 */
export function validateSoftVector(
  out: IAutoMovieViolationAppendSink,
  path: string,
  value: IAutoMovieVector3,
): void {
  for (const axis of ["x", "y", "z"] as const)
    validateSoftNumeric(
      out,
      `${path}.${axis}`,
      `${axis} component`,
      value[axis],
      -Infinity,
      false,
      Infinity,
    );
}
