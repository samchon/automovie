import { AutoMovieEngineMath } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanStagger,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";
import { planHumanAction } from "../../../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../../../action-preparation/prepareHumanPlan";
import { PERTURB_ACTION_ACCEPTS } from "../../contact-response/perturb/PERTURB_ACTION_ACCEPTS";
import { PERTURB_ACTION_INTERRUPTS } from "../../contact-response/perturb/PERTURB_ACTION_INTERRUPTS";
import { PERTURB_ACTION_PHYSICAL } from "../../contact-response/perturb/PERTURB_ACTION_PHYSICAL";
import { STAGGER_MAX_STEPS } from "../stagger-bounds/STAGGER_MAX_STEPS";
import type { IAdmittedStagger } from "../stagger-recovery/IAdmittedStagger";
import { staggerRecovery } from "../staggerRecovery";
import { planRecoveredStagger } from "./planRecoveredStagger";

/**
 * Prepare a stagger as an action of its own: the push its parameters state,
 * caught by the recovery `staggerRecovery` lays, cut and accepted as a
 * perturbation is (`perturb` plays the same recovery past its absorb).
 *
 * A push no recovery steps catch is refused on `speed`, bounded by the fastest
 * push this body catches from this entry and direction: the greatest speed a
 * bisection over the recovery's own reader finds caught, to a 2⁻¹⁰ share of
 * the asked speed (ten readings). A body that catches no push at all, such as
 * one standing on one foot, is refused with no feasible speed.
 *
 * @param context The stagger's context.
 * @returns The prepared recovery.
 * @throws {AutoMovieMotionHumanRefusal} When the speed is not positive, the
 *   manner is out of range or no steps catch the push.
 */
export function prepareStagger(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStagger.IParams>,
): IAutoMovieMotionHumanPrepared {
  const admitted: IAdmittedStagger = staggerRecovery(context);
  const speed: number = context.params.speed;
  if (admitted.recovery === null) {
    const missed = (asked: number): number =>
      admitted.catches(asked) === null ? 1 : 0;
    const fastest: number | null =
      missed(Number.MIN_VALUE) === 1
        ? null
        : AutoMovieEngineMath.bracketedCrossing({
            f: missed,
            past: (value: number): boolean => value > 0,
            low: Number.MIN_VALUE,
            high: speed,
            known: { low: 0, high: 1 },
            tolerance: speed / 1024,
          }).low;
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "speed",
      value: speed,
      feasible:
        fastest === null
          ? null
          : { kind: "range", minimum: 0, maximum: fastest, unit: "m/s" },
      reason: `no ${STAGGER_MAX_STEPS} recovery steps catch a push of ${speed} m/s from this stance`,
      fix:
        fastest === null
          ? "stand on both feet before the push, or play a knockdown"
          : `give a push of at most ${fastest.toFixed(2)} m/s, or play a knockdown`,
    });
  }
  const plan: IAutoMovieMotionHumanActionPlan = planRecoveredStagger(
    context,
    admitted.recovery,
    admitted.fixed,
  );
  return {
    ...prepareHumanPlan(planHumanAction(plan, context)),
    end: plan.end,
    ...(plan.physicalWindow === undefined
      ? {}
      : { physicalWindow: plan.physicalWindow }),
    physical: PERTURB_ACTION_PHYSICAL,
    accepts: PERTURB_ACTION_ACCEPTS,
    interrupts: PERTURB_ACTION_INTERRUPTS,
  };
}
