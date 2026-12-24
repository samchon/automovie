import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { AutoMovieHumanoidRegion } from "../../../../skeleton/AutoMovieHumanoidRegion";
import type { IAutoMovieMotionManner } from "../../../profile/IAutoMovieMotionManner";
import type { IAutoMovieMotionHumanBalance } from "../../balance/IAutoMovieMotionHumanBalance";

/**
 * A clinch grip taken with both hands on a partner within reach and held.
 *
 * It has no pummelling, underhook, overhook or footwork of a throw's turn-in
 * (Koshida et al. 2016).
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanClinch {
  /** Parameters. */
  export interface IParams {
    /** Keep the centre of mass over the feet through the grip; not when absent. */
    balance?: IAutoMovieMotionHumanBalance;

    /** The partner gripped. */
    partner: string;

    /** The grip; `plum` when absent. */
    grip?: IAutoMovieMotionHumanClinch.Grip;

    /**
     * The collar hand of `collarSleeve`, or the arm around the neck of
     * `headlock`; the performer's dominant hand when absent.
     */
    hand?: AutoMovieHumanSide;

    /**
     * Seconds the grip is held once both hands have closed; 2 when absent
     * (provisional: no study of a grip's duration was read).
     *
     * @minimum 0
     */
    hold?: number;

    /**
     * A throw's entry (tsukuri): the regions brought together over planted feet
     * while the hands reach; none when absent.
     */
    under?: IParamsUnder;

    /** How it is performed. */
    manner?: IAutoMovieMotionManner;
  }

  /** The regions that a throw turns over. */
  export interface IParamsUnder {
    /** This body's region the partner turns over. */
    fulcrum: AutoMovieHumanoidRegion;

    /** The partner's region that lies on it. */
    on: AutoMovieHumanoidRegion;
  }

  /**
   * How the hands take the partner.
   *
   * - `plum`: the two-handed neck tie of Muay Thai, both palms on the nape
   * - `collarSleeve`: judo's grip that opens a throw (kumikata), one hand on the
   *   far collar and the other on the near sleeve at the elbow
   * - `headlock`: from behind the partner, one arm round the neck with its
   *   forearm across the throat, and the other palm on the back of the head
   */
  export type Grip = "plum" | "collarSleeve" | "headlock";
}
