import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanReach } from "../../reach/IAutoMovieMotionHumanReach";
import type { IAutoMovieMotionHumanPhases } from "../../timing/IAutoMovieMotionHumanPhases";

/**
 * Set a neck loop over a partner's head with both hands: a ribbon medal over a
 * bowed head, or a necklace from behind a seated partner. The loop, held in one
 * hand at one of its handles, is taken in the other hand at its other handle,
 * raised above the partner's crown, lowered around the head to the neck and
 * laid with its back on the nape, its front falling onto the chest; from then
 * it is worn on the partner's upper chest and the hands let go.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanPlaceOverHead {
  /**
   * The loop's scene subject, held at entry in one hand at `holdLeft` or
   * `holdRight`, with `wear` and `front` sockets and an `opening` aperture.
   */
  prop: string;

  /**
   * The performer who receives it, who bows, kneels or sits first when the
   * crown is high.
   */
  partner: string;

  /**
   * The hand that holds the loop at entry; the one holding it as the act
   * starts, else the dominant hand, when absent. The other hand takes the
   * loop's other handle.
   */
  side?: AutoMovieHumanSide;
}

/** The loop measure and the reach of an over-head placement. */
export namespace IAutoMovieMotionHumanPlaceOverHead {
  /** A held loop with fixed aperture geometry. */
  export interface IMeasure extends IAutoMovieMotionHumanPlaceOverHead {
    /** Selects the neck-loop course. */
    type: "neckLoop";
  }

  /** A neck-loop course on the dresser's authored clock. */
  export interface IReach<Instant extends string> extends IMeasure {
    /** The act's phases. The recipient keeps the receiving posture. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The times to clear the crown, seat the nape, and release. */
    times: IAutoMovieMotionHumanReach.IOverHeadAt<Instant>;
  }
}
