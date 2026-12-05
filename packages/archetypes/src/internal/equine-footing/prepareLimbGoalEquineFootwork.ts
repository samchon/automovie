import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeEquineBank } from "../../animals/AutoMovieArchetypeEquineBank";
import { AutoMovieArchetypeEquineScramble } from "../../animals/AutoMovieArchetypeEquineScramble";
import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/AutoMovieArchetypeQuadrupedFooting";
import type { IQuadrupedRidePoseGoal } from "../quadruped-placement/IQuadrupedRidePoseGoal";

import type { IEquineFootworkPlan } from "./IEquineFootworkPlan";
import type { EquineFootworkLimbGoal } from "./EquineFootworkLimbGoal";
import { prepareSlideGoalEquineFootwork } from "./prepareSlideGoalEquineFootwork";

/**
 * A hoof's goal under the admitted techniques: a scramble's bounds for either
 * pair, then, for a hind, an arena slide's moving contact and a bank slide's
 * sliding seat.
 * Parameter plan: The admitted technique plan.
 * Parameter fore: Whether the hoof is a fore.
 * Parameter neutral: The hoof's neutral point, model metres.
 * Parameter attachment: The limb's attachment, model metres.
 * Parameter footing: The trajectory's prepared footing.
 * Returns: Reader of the film second, the gait's goal and the body's world
 * placement: the goal.
 */
export function prepareLimbGoalEquineFootwork(
  plan: IEquineFootworkPlan,
  fore: boolean,
  neutral: IAutoMovieVector3,
  attachment: IAutoMovieVector3,
  footing: AutoMovieArchetypeQuadrupedFooting.IPlan | undefined,
  fixedFooting: boolean = false,
): EquineFootworkLimbGoal {
  const scramble: EquineFootworkLimbGoal = AutoMovieArchetypeEquineScramble.prepareGoal(
    plan.scramble,
    fore,
    neutral,
    attachment,
    footing,
    fixedFooting,
  );
  if (fore) {
    const step: (t: number, goal: IQuadrupedRidePoseGoal) => IQuadrupedRidePoseGoal =
       AutoMovieArchetypeEquineBank.prepareStep(plan.bank);
    return (
      t: number,
      goal: IQuadrupedRidePoseGoal,
      placement: IAutoMovieTransform,
    ): IQuadrupedRidePoseGoal => step(t, scramble(t, goal, placement));
  }
  const slide: (t: number, goal: IQuadrupedRidePoseGoal) => IQuadrupedRidePoseGoal =
     prepareSlideGoalEquineFootwork(plan.slide, neutral);
  const bank: EquineFootworkLimbGoal = AutoMovieArchetypeEquineBank.prepareGoal(
    plan.bank,
    neutral,
    attachment,
    footing,
  );
  return (
    t: number,
    goal: IQuadrupedRidePoseGoal,
    placement: IAutoMovieTransform,
  ): IQuadrupedRidePoseGoal =>
    bank(t, slide(t, scramble(t, goal, placement)), placement);
}
