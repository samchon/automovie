import type {
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { HUMAN_BODY_FIT_TOLERANCE } from "../HUMAN_BODY_FIT_TOLERANCE";
import type {
  IHumanBodyFitMeritEvaluation,
} from "../IHumanBodyFitMeritEvaluation";
import type { IHumanBodyFitMeritMerit } from "../IHumanBodyFitMeritMerit";
import {
  HUMAN_FIT_VARIABLES_BODY,
} from "../variables/HUMAN_FIT_VARIABLES_BODY";
import {
  prepareHumanFitVariablesVector,
} from "../variables/prepareHumanFitVariablesVector";
import type { Candidate } from "./Candidate";

/**
 * Every world-height row changes by the same signed rigid translation. A common
 * vertical placement preserves angles, self-distances and the identity of the
 * lowest support on each part. Check the complete translated pose.
 */
export function prepareSupportHeight(): (
  pose: IAutoMovieMotionHumanPosture,
  targets: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[],
  merit: IHumanBodyFitMeritMerit,
) => Candidate {
  const vector: ReturnType<typeof prepareHumanFitVariablesVector> =
    prepareHumanFitVariablesVector(HUMAN_FIT_VARIABLES_BODY);
  return (pose, targets, merit) => {
    const reading: IHumanBodyFitMeritEvaluation = merit.evaluate(vector(pose));
    if (merit.holds(reading.misses)) return pose;
    const tolerance: number = HUMAN_BODY_FIT_TOLERANCE;
    let low: number = -Infinity;
    let high: number = Infinity;
    for (const h of reading.r.heights) low = Math.max(low, -tolerance - h);
    for (const i of reading.touching)
      high = Math.min(high, tolerance - reading.r.heights[i]!);
    for (const [i, target] of targets.entries()) {
      if (
        target.axes !== undefined &&
        !target.axes.some((axis: "x" | "y" | "z"): boolean => axis === "y")
      )
        continue;
      const dy: number = target.goal.y - reading.r.points[i]!.y;
      low = Math.max(low, dy - tolerance);
      high = Math.min(high, dy + tolerance);
    }
    if (low > high || (low <= 0 && high >= 0)) return undefined;
    const y: number = pose.root.y + (low + high) / 2;
    const moved: IAutoMovieMotionHumanPosture = {
      ...pose,
      root: { ...pose.root, y },
    };
    return merit.holds(merit.evaluate(vector(moved)).misses)
      ? moved
      : undefined;
  };
}
