import { AutoMovieEngineGravity } from "@automovie/engine";
import type { IAutoMovieMotionHumanRun } from "@automovie/interface";

import type { IRunBody } from "./IRunBody";
import { runGait } from "./runGait";

/**
 * The speed a pace runs at on a body, m/s: the Froude number's own relation,
 * v = √(Fr · g · l) with l the body's hip height, the speed walk.locomote
 * plans the pace's strides at before any manner, fatigue or facing scales
 * it.
 * Parameter body: The body's hip height.
 * Parameter pace: The pace; `run` when absent, as the plan defaults.
 * Returns: The speed, m/s.
 */
export function runSpeed(
  body: IRunBody,
  pace: IAutoMovieMotionHumanRun.IParams["pace"] = "run",
): number {
  return Math.sqrt(
    runGait(pace ?? "run").froude *
      AutoMovieEngineGravity.STANDARD *
      body.measure.hipHeight,
  );
}
