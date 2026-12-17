import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEvaluation,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { mapHumanActionPlan } from "../action-preparation/mapHumanActionPlan";
import { prepareHumanArmSwing } from "../arm-trajectory/swing/prepareHumanArmSwing";
import { SIDES } from "../reference-frames/SIDES";

/**
 * A plan whose arms, written as joints with no hand goal, swing out by the
 * least abduction that clears the thighs as the tangle audit measures it
 * (`HumanArmSwing`): a gliding or riding body's hanging arms would otherwise
 * lay their fingers into the thighs the legs bring under them. An arm with a
 * hand goal is the fit's to clear and is left alone.
 *
 * The plan and each plan its preparation settles swing alike
 * (`mapHumanActionPlan`). A settled grip's trajectory writes its arm as joints,
 * so name only the arms that hang. A selective read that demands no swung arm
 * is the plan's own, since the swing writes only those arms' upper arm joints.
 * One that demands a swung arm reads the whole posture, since the swing clears
 * the arm against the legs, trunk and other arm the demand may leave stale.
 * Parameter plan: The plan.
 * Parameter body: The body.
 * Parameter sides: The arms that hang, both when absent; an arm the plan lays on
 * something (a hand on a rail or a grip) is left out.
 * Returns: The plan with its hanging arms let out, before and after preparation.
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
  const arms: readonly AutoMovieMotionHumanChannel[] = sides.map(
    (side: AutoMovieHumanSide): AutoMovieMotionHumanChannel =>
      side === "left" ? "leftArm" : "rightArm",
  );
  return mapHumanActionPlan(
    plan,
    (
      source: IAutoMovieMotionHumanActionPlan,
    ): IAutoMovieMotionHumanActionPlan => {
      const read: IAutoMovieMotionHumanActionPlan.Read = source.posture;
      const posture: IAutoMovieMotionHumanActionPlan.Read = (
        t: number,
        projection?: IAutoMovieMotionHumanPosture.Projection,
        evaluation?: IAutoMovieMotionHumanEvaluation,
      ): IAutoMovieMotionHumanPosture => swing(read(t, projection, evaluation));
      return {
        ...source,
        posture,
        preparePosture: (
          channels: readonly AutoMovieMotionHumanChannel[],
        ): IAutoMovieMotionHumanActionPlan.Read =>
          arms.some((arm: AutoMovieMotionHumanChannel): boolean => channels.includes(arm))
            ? posture
            : (source.preparePosture?.call(source, channels) ?? read),
      };
    },
  );
}
