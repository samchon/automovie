import type {
  IAutoMovieMotionPlan,
  IAutoMovieMotionProgram,
  IAutoMovieMotionProgramError,
  IAutoMovieResult,
} from "@automovie/interface";

import { lowerMotionProgram } from "./lowerMotionProgram";
import { prepareMotionProgram } from "./prepareMotionProgram";
import type { MotionTrace } from "./trace/MotionTrace";

/** Bind the common representation using its complete root publication policy. */
export function compileMotionProgram(
  program: IAutoMovieMotionProgram,
  trace?: MotionTrace,
): IAutoMovieResult<IAutoMovieMotionPlan, IAutoMovieMotionProgramError, null> {
  const lowered: ReturnType<typeof lowerMotionProgram> = lowerMotionProgram(
    program,
  );
  if (!lowered.success) return lowered;
  return {
    success: true,
    value: prepareMotionProgram(
      lowered.value.roots,
      lowered.value.blocks,
      trace,
    ),
  };
}
