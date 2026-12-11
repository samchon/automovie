import type { IAutoMovieMotionError, IAutoMovieValidation } from "@automovie/interface";

import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";

/** Turn a public prop preflight into admission of a template's named input. */
export function requireHumanObjectCheck(
  checked: IAutoMovieValidation<undefined, IAutoMovieMotionError>,
  axis: string,
): void {
  requireHumanValidation(checked, axis, "prop");
}
