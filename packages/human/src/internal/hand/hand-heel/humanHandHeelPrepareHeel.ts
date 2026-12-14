import {
  AutoMovieEngineEnvelope,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmLaw,
  IAutoMovieHumanArmPrior,
  IAutoMovieHumanHandHeel,
} from "@automovie/interface";

import { HUMAN_ARM_PRIOR_PRIOR } from "../../arm/arm-prior/HUMAN_ARM_PRIOR_PRIOR";
import { humanHandFormOmega } from "../hand-form/humanHandFormOmega";
import { humanHandStarWholeSkin } from "../hand-star/humanHandStarWholeSkin";

/**
 * The heel's point at a station and phase.
 *
 * @param input The heel's inputs.
 * @returns The heel section by station in millimetres, with its point
 * reader taking the arm section's phase in radians.
 */
export function humanHandHeelPrepareHeel(
  input: IAutoMovieHumanHandHeel.IInput,
): (a: number) => Pick<IAutoMovieHumanArmLaw.ISection, "anchor" | "point"> {
  const prior: IAutoMovieHumanArmPrior.IHandPrior =
    HUMAN_ARM_PRIOR_PRIOR.hand;
  const smooth: (ratio: number) => number =
    AutoMovieEngineEnvelope.prepareSmooth();
  const smoother: (ratio: number) => number =
    AutoMovieEngineMotionSampling.prepareMinimumJerk().share;
  const span: number = prior.branch - prior.crease;
  const phase: number = humanHandFormOmega();
  return (a: number): Pick<IAutoMovieHumanArmLaw.ISection, "anchor" | "point"> => {
    const anchor: AutoMovieVector3Tuple = input.map([a, 0, 0]);
    const closing: number = smooth(
      (a - prior.branch + prior.thenar.reach) / prior.thenar.reach,
    );
    const v: number = smoother((a - prior.crease) / span);
    const boneAt: ((t: number) => AutoMovieVector3Tuple) | undefined =
      v === 1 ? undefined : input.prepareBone(a, anchor);
    return {
      anchor,
      point: (t: number): AutoMovieVector3Tuple => {
        const whole: AutoMovieVector3Tuple = humanHandStarWholeSkin(
          input.form.whole,
          a,
          phase - t,
        );
        const opening: AutoMovieVector3Tuple = input.form.opening(a, t);
        const skin: AutoMovieVector3Tuple = input.map([
          a,
          whole[1] + closing * (opening[1] - whole[1]),
          whole[2] + closing * (opening[2] - whole[2]),
        ]);
        if (boneAt === undefined) return skin;
        const bone: AutoMovieVector3Tuple = boneAt(t);
        return [
          bone[0] + v * (skin[0] - bone[0]),
          bone[1] + v * (skin[1] - bone[1]),
          bone[2] + v * (skin[2] - bone[2]),
        ];
      },
    };
  };
}
