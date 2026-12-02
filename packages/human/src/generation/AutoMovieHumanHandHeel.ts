import type {
  AutoMovieVector3Tuple,
  IAutoMovieArcLengthJet,
  IAutoMovieHumanArmLaw,
  IAutoMovieHumanArmPrior,
  IAutoMovieHumanHandHeel,
} from "@automovie/interface";

import { AutoMovieHumanSeam } from "../lofting/AutoMovieHumanSeam";
import { AutoMovieHumanArmPrior } from "./AutoMovieHumanArmPrior";
import { AutoMovieHumanHandForm } from "./AutoMovieHumanHandForm";
import { AutoMovieHumanHandStar } from "./AutoMovieHumanHandStar";
import { AutoMovieEngineEnvelope } from "@automovie/engine";

/**
 * The wrist heel: the hand's skin from the wrist crease to the thumb's
 * branch, where the forearm's bone tube hands over to the hand, its own
 * piece with the carpus's axis (the hand's own frame, along the third
 * metacarpal's direction) and not the forearm's.
 *
 * At each station `a` of the hand's own axis (the crease at `PRIOR.hand.crease`,
 * the branch at `PRIOR.hand.branch`) and phase `t`, the heel's point is the
 * bone tube's point there (`bone`, the arm's cut of its tube by the plane
 * square to the hand: the arm owns the tube and publishes where it ends,
 * `AutoMovieHumanWristSpan.end`) drawn to the hand's skin by the quintic
 * smooth step `v` of the way from the crease to the branch:
 *
 * ```text
 * p(a, t) = bone(a, t) + v (skin(a, t) - bone(a, t))
 * v = smoother((a - crease) / (branch - crease))
 * ```
 *
 * where `skin` is the hand form's heel star (`wholeSkin`) handing over to the
 * palm's run and the thumb's opening across the thenar's reach. At the crease
 * `v` is 0, with its first and second derivatives, so the heel there is the
 * bone tube's own section and the seam with the forearm is G2 by construction:
 * the heel publishes the crease layer's jet ({@link prepareCreaseJet}) by arclength
 * and the forearm copies it (`AutoMovieHumanSeam`, J1). At the branch `v` is 1
 * with zero slope and curvature, so the palm's and thenar's chains inherit the
 * hand's skin untouched.
 */
export namespace AutoMovieHumanHandHeel {
  /**
   * The heel's point at a station and phase.
   *
   * @param input The heel's inputs.
   * @returns The heel section by station in millimetres, with its point
   * reader taking the arm section's phase in radians.
   */
  export function prepareHeel(
    input: IAutoMovieHumanHandHeel.IInput,
  ): (a: number) => Pick<IAutoMovieHumanArmLaw.ISection, "anchor" | "point"> {
    const prior: IAutoMovieHumanArmPrior.IHandPrior =
      AutoMovieHumanArmPrior.PRIOR.hand;
    const smooth: (ratio: number) => number =
      AutoMovieEngineEnvelope.prepareSmooth();
    const smoother: (ratio: number) => number =
      AutoMovieEngineEnvelope.prepareSmoother();
    const span: number = prior.branch - prior.crease;
    const phase: number = AutoMovieHumanHandForm.omega();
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
          const whole: AutoMovieVector3Tuple = AutoMovieHumanHandStar.wholeSkin(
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

  /**
   * The jet of the crease layer's section at a phase, by arclength: the point,
   * unit tangent and curvature vector the forearm copies so its last section
   * meets the heel G2.
   *
   * @param input The heel's inputs.
   * @returns The crease jet at the arm section's phase in radians.
   */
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
}
