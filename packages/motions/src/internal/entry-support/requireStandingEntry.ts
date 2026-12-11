import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResult,
} from "@automovie/interface";

import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";
import { admitExpectedHumanBase } from "./expectHumanBase";

/** Require a standing entry through the original unwrapped authoring path. */
export function requireStandingEntry(context: IAutoMovieMotionHumanActionContext): void {
  const admitted: ReturnType<typeof admitStandingEntry> = admitStandingEntry(context);
  if (!admitted.success) requireHumanValidation(admitted);
}

/** Admit a standing entry or an airborne entry that may land. */
export function admitStandingEntry(
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieResult<undefined, IAutoMovieMotionError, null> {
  return context.entry.base.kind === "airborne"
    ? { success: true, value: undefined }
    : admitExpectedHumanBase(context, "standing");
}
