import type { IQuadrupedPelvisHip } from "./IQuadrupedPelvisHip";
import type { IQuadrupedRootRangeConstraint } from "./IQuadrupedRootRangeConstraint";
import { slackQuadrupedRootRange } from "./slackQuadrupedRootRange";

/**
 * Express one hind's unloaded height allowance only when its swing may shorten.
 * At every pelvis angle the root cap is the goal height plus the leg's
 * vertical reach minus the hip height. Offset that cap before intersecting
 * the two hinds so the planted hoof keeps its exact constraint.
 */
export function quadrupedPelvisHip(
  constraint: IQuadrupedRootRangeConstraint,
  shorten: boolean,
): IQuadrupedPelvisHip {
  const { goal, reach } = constraint;
  return {
    joint: constraint.pelvis!,
    goal: shorten
      ? { ...goal, y: slackQuadrupedRootRange(goal.y, constraint) }
      : goal,
    reach,
  };
}
