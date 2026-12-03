import type { AutoMovieHumanSide } from "../human/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanReach } from "./IAutoMovieMotionHumanReach";

/**
 * Set a neck loop over a partner's head with both hands: a ribbon medal over a
 * bowed head, or a necklace from behind a seated partner. The loop, held in one
 * hand at one of its handles, is taken in the other hand at its other handle,
 * raised above the partner's crown, lowered around the head to the neck and
 * laid with its back on the nape, its front falling onto the chest; from then
 * it is worn on the partner's upper chest and the hands let go.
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
   * The hand that holds the loop at entry; the right when absent. The other
   * hand takes the loop's other handle.
   */
  side?: AutoMovieHumanSide;
}

/** A rigid neck loop staged for the overhead reach. */
export namespace IAutoMovieMotionHumanPlaceOverHead {
  /** A loop with fixed aperture geometry, held before lifting. */
  export interface IMeasure extends IAutoMovieMotionHumanPlaceOverHead {
    /** Select the neck-loop course. */
    type: "neckLoop";
  }

  /** The neck-loop course on the dresser's authored action clock. */
  export interface IReach<Instant extends string> extends IMeasure {
    /** The dresser's phases. The recipient keeps their displayed pose. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** Clear the crown, seat the loop at the nape, then release the carrier. */
    times: IAutoMovieMotionHumanReach.IOverHeadAt<Instant>;
  }
}
