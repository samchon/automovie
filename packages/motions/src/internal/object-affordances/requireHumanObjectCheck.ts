import type { IAutoMovieMotionError } from "@automovie/interface";

import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";

/** Turn a public prop preflight into admission of a template's named input. */
export function requireHumanObjectCheck(
  checked: IAutoMovieMotionError.IResult<null>,
  axis: string,
): void {
  if (!checked.success) requireHumanValidation(checked, axis, "prop");
}
