import type { IAutoMovieMotionHumanPerformance } from "@automovie/interface";

import { formatHumanRefusal } from "../../../internal/human-refusal-diagnostics/formatHumanRefusal";
import { AutoMovieMotionHumanPerformance } from "../../../primitives/human/perform/AutoMovieMotionHumanPerformance";

/** Require complete choreography before measuring a capture's display. */
export function requireCapturePerformance(
  input: IAutoMovieMotionHumanPerformance.IInput,
): AutoMovieMotionHumanPerformance {
  const performance = AutoMovieMotionHumanPerformance.prepare(input);
  if (performance.success) return performance.value;
  throw new AggregateError(
    performance.errors,
    performance.errors.map((error): string => formatHumanRefusal(error)).join(
      "\n",
    ),
  );
}
