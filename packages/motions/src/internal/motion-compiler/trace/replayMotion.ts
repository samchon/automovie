import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionPlan,
} from "@automovie/interface";

import type { IMotionReplay } from "./IMotionReplay";
import { recordMotionReplay } from "./recordMotionReplay";

/** Report the first differing ordinal on every independent evidence axis. */
export function replayMotion(
  plan: IAutoMovieMotionPlan,
  expected: IMotionReplay,
  contexts?: ReadonlyMap<string, IAutoMovieMotionHumanActionContext>,
): string[] {
  const actual: IMotionReplay = recordMotionReplay(plan, expected, contexts);
  const differences: string[] = [];
  for (const axis of ["events", "refusals", "slots", "contacts"] as const) {
    const before: readonly string[] = expected[axis];
    const after: readonly string[] = actual[axis];
    for (let i: number = 0; i < Math.max(before.length, after.length); ++i)
      if (before[i] !== after[i]) {
        differences.push(
          `${axis}[${i}] expected ${before[i] ?? "<missing>"}, received ${after[i] ?? "<missing>"}`,
        );
        break;
      }
  }
  return differences;
}
