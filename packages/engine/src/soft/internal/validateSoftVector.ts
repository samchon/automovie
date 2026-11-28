import {
  IAutoMovieVector3,
  type IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { validateSoftNumeric as numeric } from "./validateSoftNumeric";

/*
 * Validate three authored vector components through the shared scalar range
 * policy.
 */
export function validateSoftVector(
  out: IAutoMovieViolationAppendSink,
  path: string,
  value: IAutoMovieVector3,
): void {
  for (const axis of ["x", "y", "z"] as const)
    numeric(
      out,
      `${path}.${axis}`,
      `${axis} component`,
      value[axis],
      -Infinity,
      false,
      Infinity,
    );
}
