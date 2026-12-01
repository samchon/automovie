import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanSecondary,
} from "@automovie/interface";

import { motionHumanSecondaryFollow } from "../compose/internal/motionHumanSecondaryFollow";

/**
 * Lets a part of the body swing after the part it hangs from: a relaxed hand
 * flapping after the forearm, a lost stirrup's leg swinging under the hip, a
 * head lolling on a limp neck.
 *
 * Each bone is an exact damped harmonic oscillator driven by its driver's
 * motion, evaluated piecewise exact under a piecewise-linear drive (Franklin,
 * Powell and Workman 1998; engine `AutoMovieEngineMotionSecondary`), so the
 * result does not depend on the sampling step and no state carries from one
 * sample to the next.
 */
export namespace AutoMovieMotionHumanSecondary {
  /**
   * Let a chain of bones swing after its driver over a window, lagging,
   * overshooting and settling as a limp segment does.
   *
   * Use it for a segment the person does not hold: a hand let go limp, a leg
   * hanging out of a lost stirrup, a head on an unconscious body. For a held
   * pose over the motion, use `AutoMovieMotionHumanPose.add`; for a hand that
   * aims, use `AutoMovieMotionHumanReach`. Hair, straps and tails are links of
   * their own entities, not of the body, and follow through the engine's
   * secondary chain directly.
   *
   * Inputs:
   *
   * - `phases`: the act's phases;
   * - `chain`: the bones that swing, from the driver outward, each the child of
   *   the one before and the first a child of `driver`;
   * - `driver`: the bone whose motion drives the chain;
   * - `frequency`: the natural frequency, hertz, higher following more tightly
   *   (absent: the `secondary.frequency` default);
   * - `damping`: the damping ratio, 1 settling without overshoot and lower
   *   ringing (absent: the `secondary.damping` default);
   * - `from`, `to`: the window the chain swings over.
   *
   * Result: one `layer`-stage modifier on the chain's channels, its influence
   * rising after `from` and falling back before `to` over a tenth of the window
   * each. The chain keeps the shape it had on the driver at `from` as its rest
   * and swings about it, so the chain's own motion in the posture beneath is
   * replaced inside the window. Each bone is held at its range's end as a joint
   * stop holds it. It reports the defaults it read, and no event or claim.
   *
   * Refusals: `parameter` on `chain` for an empty chain, on `chain[i]` for a
   * bone the body lacks or one that does not hang from the bone before it (name
   * the bones in order from the driver outward), on `frequency` for a frequency
   * that is not positive and on `damping` for a negative ratio (give a positive
   * frequency and a ratio of 0 or more); the window as the phases' influence
   * refuses it.
   *
   * Variation: none; the swing is a pure function of the driver's motion.
   *
   * Source: the exact damped oscillator under a piecewise-linear drive
   * (Franklin, Powell and Workman 1998), replacing the frame-step-dependent
   * spring bones of Godot and Unity's DampedTransform.
   *
   * @param context The occurrence's context.
   * @param props The phases, the chain, the driver, the frequency, the damping
   *   and the window.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`, as above.
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function follow<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanSecondary.IFollow<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return motionHumanSecondaryFollow(context, props);
  }
}
