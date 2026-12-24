import type { AutoMovieHumanoidBone } from "../../../../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieMotionHumanPhases } from "../../timing/IAutoMovieMotionHumanPhases";

/**
 * Contracts of closed-form secondary motion (`AutoMovieMotionHumanSecondary`).
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanSecondary {
  /**
   * A chain of the body that swings after its driver over a window
   * (`AutoMovieMotionHumanSecondary.follow`): a limp hand, a leg out of a lost
   * stirrup, a lolling head.
   *
   * @template Instant The instants the phases name.
   */
  export interface IFollow<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /**
     * The bones that swing, from the driver outward, at least one: each the
     * child of the one before, the first a child of `driver`.
     *
     * @minItems 1
     */
    chain: readonly AutoMovieHumanoidBone[];

    /** The bone whose motion drives the chain. */
    driver: AutoMovieHumanoidBone;

    /**
     * The natural frequency, hertz, positive: higher follows the driver more
     * tightly. Supply it explicitly until a sourced default is available.
     * Preparation refuses an omitted frequency.
     *
     * @exclusiveMinimum 0
     */
    frequency?: number;

    /**
     * The damping ratio, 0 or more: 1 settles without overshoot, below 1
     * overshoots and rings. Supply it explicitly until a sourced default is
     * available. Preparation refuses an omitted ratio.
     *
     * @minimum 0
     */
    damping?: number;

    /** The instant the chain starts swinging, at rest in its shape then. */
    start: Instant;

    /** The instant it has returned to the posture beneath, after `start`. */
    end: Instant;
  }
}
