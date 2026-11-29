import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";

/** Contracts of closed-form secondary motion (`AutoMovieMotionHumanSecondary`). */
export namespace IAutoMovieMotionHumanSecondary {
  /**
   * A chain that follows its driver with damped motion over a window: hair, a
   * ponytail, a hanging strap, a relaxed hand's follow-through.
   *
   * @template Instant The instants the phases name.
   */
  export interface IFollow<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;
    /** The chain's links, from the root outward, as rig link ids. */
    chain: readonly string[];
    /** The bone whose motion drives the chain. */
    driver: AutoMovieHumanoidBone;
    /** The natural frequency, hertz; the defaults key `secondary.frequency` when absent. */
    frequency?: number;
    /** The damping ratio; the defaults key `secondary.damping` when absent. */
    damping?: number;
    /** The instant the chain starts following. */
    from: Instant;
    /** The instant it stops. */
    to: Instant;
  }
}
