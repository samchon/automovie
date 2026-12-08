import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IWalkFootEnd } from "../../../../walk-foot-contacts/IWalkFootEnd";
import type { IStaggerDorsalSwing } from "../../IStaggerDorsalSwing";
import {
  STAGGER_FOOT_CLEARANCE,
} from "../../stagger-bounds/STAGGER_FOOT_CLEARANCE";
import type {
  IStaggerRecoveryStep,
} from "../../stagger-recover/IStaggerRecoveryStep";

/**
 * Prepare a step's raised-start walking swing at action-local seconds under a
 * signed lateral bow in metres: the foot rises by CLEARANCE over the rising
 * share, then follows the prepared swing plus the 16_share^2_(1-share)^2
 * lateral bump, resting at both endpoints, so it is continuous at lift-off
 * and at touch-down.
 *
 * @param rising The share of a swing a foot rises in.
 * @param step The recovery step.
 * @param from The foot's settled end at the step's start.
 * @param at The prepared walking swing by its share.
 * @param normal The unit the bow displaces the ankle along: the step's
 *   travel turned a quarter turn, or the entry's heading for a step in place.
 * @param bow The signed lateral bow, metres.
 * @returns The reader of the swinging foot at a second.
 */
export function prepareSwungAt(
  minimumJerk: (u: number) => number,
  rising: number,
  step: IStaggerRecoveryStep,
  from: IWalkFootEnd,
  at: (share: number) => IAutoMovieMotionHumanWalkFoot.IFoot,
  normal: IAutoMovieVector3,
  bow: number,
): (t: number) => IStaggerDorsalSwing {
  const CLEARANCE: typeof STAGGER_FOOT_CLEARANCE = STAGGER_FOOT_CLEARANCE;
  const swingTime: number = step.land - step.start;
  const travel: number = 1 - rising;
  return (t: number): IStaggerDorsalSwing => {
    const u: number = (t - step.start) / swingTime;
    const ratio: number = Math.max(0, (u - rising) / travel);
    const swung: IAutoMovieMotionHumanWalkFoot.IFoot =
      u < rising
        ? {
            placement: {
              ankle: {
                ...from.ankle,
                y:
                  from.ankle.y +
                  CLEARANCE * minimumJerk(u / rising),
              },
              rotation: from.rotation,
            },
            toes: from.toes,
          }
        : at(ratio);
    const bump: number = 16 * ratio * ratio * (1 - ratio) * (1 - ratio);
    return {
      ...swung,
      placement: {
        ...swung.placement,
        ankle: AutoMovieEngineVector3.add(
          swung.placement.ankle,
          AutoMovieEngineVector3.scale(normal, bow * bump),
        ),
      },

      // The pelvis reads the swing from its lift-off on: a foot still
      // rising bears its claim on the hips as a stance does.
      swing: { u: ratio, off: step.start, on: step.land },
      ratio: u,
      step,
    };
  };
}
