import type { AutoMovieVector3Tuple, IAutoMovieArcLengthJet, IAutoMovieHumanHandHeel } from "@automovie/interface";
import { AutoMovieHumanSeam } from "../../../lofting/AutoMovieHumanSeam";
import { AutoMovieHumanArmPrior } from "../../../generation/AutoMovieHumanArmPrior";

import { prepareHeel } from "./prepareHeel";

export function prepareCreaseJet(
  input: IAutoMovieHumanHandHeel.IInput,
): (t: number) => IAutoMovieArcLengthJet {
  const crease: number = AutoMovieHumanArmPrior.PRIOR.hand.crease;
  const { point } = prepareHeel(input)(crease);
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

    return AutoMovieHumanSeam.publish(at, d1, d2);
  };
}

/*
 * Step of the phase for the crease jet's derivatives, radians.
 */
const PHASE_STEP: number = 1e-3;
