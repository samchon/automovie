import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanArmSwing } from "../../posture/internal/HumanArmSwing";

/*
 * A plan whose arms, written as joints with no hand goal, swing out by the
 * least abduction that clears the thighs as the tangle audit measures it
 * (`HumanArmSwing`): a gliding or riding body's hanging arms would otherwise
 * lay their fingers into the thighs the legs bring under them. An arm with a
 * hand goal is the fit's to clear and is left alone.
 * Parameter plan: The plan.
 * Parameter body: The body.
 * Parameter sides: The arms that hang, both when absent; an arm the plan lays on
 * something (a hand on a rail) is left out.
 * Returns: The plan with its hanging arms let out.
 */
export function prepareSwungArms(
  plan: IAutoMovieMotionHumanActionPlan,
  body: IAutoMovieMotionHumanBody,
  sides: readonly AutoMovieHumanSide[] = SIDES,
): IAutoMovieMotionHumanActionPlan {
  if (sides.length === 0) return plan;
  const swing: ReturnType<typeof prepareHumanArmSwing> = prepareHumanArmSwing(
    body,
    sides,
  );
  return {
    ...plan,
    posture: (
      ...args: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>
    ): IAutoMovieMotionHumanPosture => swing(plan.posture(...args)),
  };
}

/*
 * The two arms.
 */
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
