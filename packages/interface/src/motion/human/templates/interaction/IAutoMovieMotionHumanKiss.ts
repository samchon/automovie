import type { AutoMovieHumanoidRegion } from "../../../../skeleton/AutoMovieHumanoidRegion";
import type { IAutoMovieMotionManner } from "../../../profile/IAutoMovieMotionManner";

/**
 * A kiss: the lips brought to a partner's region by leaning from the hips and
 * bending the neck, the feet where they stand.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanKiss {
  /** A participant of a jointly timed hand kiss. */
  export type HandRole = "kisser" | "presenter";

  /** Parameters. */
  export interface IParams {
    /** The partner. */
    partner: string;

    /**
     * The partner's region. With `handRole`, `handBackLeft` or `handBackRight`,
     * the hand both participants share.
     */
    region: AutoMovieHumanoidRegion;

    /**
     * The performer's part in a hand kiss both perform. When absent, the region
     * is kissed where the partner holds it.
     */
    handRole?: HandRole;

    /**
     * Which way the head turns for a cheek or the lips, so that the noses stay
     * clear; `right` when absent. Güntürkün (2003) observed a two-to-one
     * rightward bias, which Sedgewick et al. (2019) did not find.
     */
    side?: "left" | "right";

    /** Seconds the lips stay; 0.6 when absent (provisional). */
    hold?: number;

    /** How it is performed. */
    manner?: IAutoMovieMotionManner;
  }
}
