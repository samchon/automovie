import { AutoMovieEngineMath, AutoMovieEngineVector3 } from "@automovie/engine";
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
 * A push no recovery steps catch is refused on `speed`. The same recovery
 * reader searches down toward the standing capture bound for an admitted
 * witness, then brackets its upper edge to a 2⁻¹⁰ share of the asked speed.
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
    const { centre, outlines, w } = admitted.fixed;
    // The standing support can hold an extrapolated centre no farther than
    // its forwardmost sole point. Tiny pushes inside it need not yield an
    // admissible step, so a failed near-zero trial cannot rule out recovery.
    const extent: number = Math.max(0, ...[...outlines.left, ...outlines.right].map((point) =>
      AutoMovieEngineVector3.dot(AutoMovieEngineVector3.subtract(point, centre), admitted.push),
    ));
    const standing: number = Math.min(speed, w * extent);
    const resolution: number = speed / 1024;
    let high: number = speed;
    let witness: number | undefined;
    // Search both sides of the standing bound, nearer the asked speed first.
    for (const floor of [standing, 0]) {
      while (high - floor > resolution) {
        const probe: number = floor + (high - floor) / 2;
        if (missed(probe) === 0) {
          witness = probe;
          break;
        }
        high = probe;
      }
      if (witness !== undefined) break;
    }
    const range = witness === undefined ? null : {
      kind: "range" as const,
      minimum: witness,
      maximum: AutoMovieEngineMath.bracketedCrossing({
        f: missed,
        past: (value: number): boolean => value > 0,
        low: witness,
        high,
        known: { low: 0, high: 1 },
        tolerance: resolution,
      }).low,
      unit: "m/s",
    };
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "speed",
      value: speed,
      feasible: range,
      reason: `no ${STAGGER_MAX_STEPS} recovery steps catch a push of ${speed} m/s from this stance`,
      fix:
        range === null
          ? "stand on both feet before the push, or play a knockdown"
          : `give a push within the measured range, or play a knockdown`,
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
