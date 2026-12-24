import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionMeeting } from "../../../schedule/IAutoMovieMotionMeeting";

/**
 * A high five, a low five, a fist bump or a toast: two partners each bring one
 * hand, or the prop it holds, to one shared point at one shared instant.
 *
 * Both give the same parameters, each naming the other as the partner.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanHighFive {
  /** Parameters. */
  export interface IParams {
    /** The partner. */
    partner: string;

    /** The variant; `high` when absent. */
    kind?: IAutoMovieMotionHumanHighFive.Kind;

    /** The hand, the same for both partners; the initiator's dominant hand when absent. */
    hand?: AutoMovieHumanSide;

    /**
     * The subject id of the prop the hand holds, which meets the partner's prop
     * in place of the hand, as two glasses clink. No prop when absent.
     */
    prop?: string;

    /**
     * The prop's point that meets, one of its affordance ids; `lip` when
     * absent.
     */
    point?: string;

    /**
     * The film seconds the hands meet over: they meet no earlier than `start`,
     * each hand leaving only as early as it needs to, and part at `end`. The
     * natural meeting when absent.
     */
    window?: IAutoMovieMotionMeeting.IWindow;

    /**
     * The point where the hands meet, world metres, such as the one point that
     * several pairs share in a toast of four. Between the pair when absent.
     */
    at?: IAutoMovieVector3;
  }

  /**
   * Palms struck above the heads (`high`), a palm struck down onto a palm held
   * up (`low`), or fists met at the chests (`fist`).
   */
  export type Kind = "high" | "low" | "fist";
}
