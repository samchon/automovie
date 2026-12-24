import type { IAutoMovieMotionHumanSeated } from "../templates/locomotion/IAutoMovieMotionHumanSeated";

/**
 * A described seat that bears the seat bones.
 *
 * A foot that cannot keep its place while the body sits goes to the rest the
 * seat declares for it, or hangs when there is none.
 *
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export interface IAutoMovieMotionHumanBaseSupportSeat<
  Instant extends string = string,
> {
  /** The variant's tag. */
  type: "seat";

  /** The sitting surface, followed with its carrier when it names one. */
  seat: IAutoMovieMotionHumanSeated.ISeat;

  /**
   * Override the timing of linked rests or grips on the enclosing clock.
   *
   * Read each target from the seat at its actual carrier pose. An absent
   * link adds no contact. A declared link to a missing target refuses.
   */
  contacts?: readonly IAutoMovieMotionHumanBaseSupportSeat.IContact<Instant>[];
}

export namespace IAutoMovieMotionHumanBaseSupportSeat {
  /** One continuous reach to a support linked by the selected seat. */
  export interface IContact<Instant extends string> {
    readonly type: "footrest" | "handhold";
    readonly side: "left" | "right";
    readonly start: Instant;
    /** Omit to hold through the end of the seat contact. */
    readonly end?: Instant;
  }
}
