import type {
  AutoMovieVector3Tuple,
  IAutoMovieArcLengthJet,
  IAutoMovieHumanHandHeel,
} from "@automovie/interface";

import { HUMAN_ARM_PRIOR_PRIOR } from "../../arm/arm-prior/HUMAN_ARM_PRIOR_PRIOR";
import { humanSeamPublish } from "../../seam/seam/humanSeamPublish";
import { humanHandHeelPrepareHeel } from "./humanHandHeelPrepareHeel";

/**
 * The jet of the crease layer's section at a phase, by arclength: the point,
 * unit tangent and curvature vector the forearm copies so its last section
 * meets the heel G2.
 *
 * @param input The heel's inputs.
 * @returns The crease jet at the arm section's phase in radians.
 */
export function humanHandHeelPrepareCreaseJet(
  input: IAutoMovieHumanHandHeel.IInput,
): (t: number) => IAutoMovieArcLengthJet {
  const crease: number = HUMAN_ARM_PRIOR_PRIOR.hand.crease;
  const { point } = humanHandHeelPrepareHeel(input)(crease);
  return (t: number): IAutoMovieArcLengthJet => {
    const before: AutoMovieVector3Tuple = point(t - PHASE_STEP);
    const at: AutoMovieVector3Tuple = point(t);
    const after: AutoMovieVector3Tuple = point(t + PHASE_STEP);
    const d1: number[] = at.map(
      (_: number, k: number): number =>
        (after[k]! - before[k]!) / (2 * PHASE_STEP),
    );
    const d2: number[] = at.map(
      (v: number, k: number): number =>
        (before[k]! - 2 * v + after[k]!) / (PHASE_STEP * PHASE_STEP),
    );

    return humanSeamPublish(at, d1, d2);
  };
}

/**
 * Step of the phase for the crease jet's derivatives, radians.
 */
const PHASE_STEP: number = 1e-3;
