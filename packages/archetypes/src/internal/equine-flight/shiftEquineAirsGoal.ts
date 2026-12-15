import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { EquineBodyPoseLimb } from "../equine-body-placement/EquineBodyPoseLimb";
import type { IEquineBodyPoseGoal } from "../equine-body-placement/IEquineBodyPoseGoal";
import { movedEquineStanceSupport } from "../equine-footing/movedEquineStanceSupport";

/**
 * A pose moved by a level translation: the trunk shifted and each placed
 * anchor with it.
 */
export function shiftEquineAirsGoal(
  goal: IEquineBodyPoseGoal,
  by: IAutoMovieVector3,
): IEquineBodyPoseGoal {
  const limbs: Record<
    AutoMovieArchetypeQuadrupedBody.Limb,
    EquineBodyPoseLimb
  > = {
    ...goal.limbs,
  };
  for (const limb of AutoMovieArchetypeQuadrupedBody.LIMBS) {
    const state: EquineBodyPoseLimb = goal.limbs[limb];
    if (state.kind === "placed")
      limbs[limb] = {
        ...state,
        anchor: AutoMovieCoreVector3.add(state.anchor, by),
      };
  }
  return { trunk: movedEquineStanceSupport(goal.trunk, by), limbs };
}
