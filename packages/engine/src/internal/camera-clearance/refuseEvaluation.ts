import type { IAutoMovieViolationAppendSink } from "@automovie/interface";

import type { ITake } from "./ITake";
import { safeThrownDescription } from "./safeThrownDescription";

/**
 * Address a take whose clock or evaluation threw.
 */
export function refuseEvaluation(
  out: IAutoMovieViolationAppendSink,
  take: ITake,
  error: unknown,
): void {
  return out.push(
    "range",
    `$staged.scene.cameras[${take.index}].clearance`,
    `camera clearance could not evaluate its fixed-clock input: ${safeThrownDescription(error)}`,
    take.camera.clearance,
  );
}
