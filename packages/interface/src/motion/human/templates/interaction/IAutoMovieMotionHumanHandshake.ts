import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";

/**
 * A handshake of two partners on one shared meeting and clock.
 *
 * Partners meet palm to palm, clasp, pump and release. Planted feet stay in
 * place. Seated partners may lean to reach.
 *
 * All outcomes publish `ready` and `relax`. A shake adds `clasp` and
 * `gripClosed` at `ready`, `shakeEnd` when its pumps end, and `release` at
 * `relax`, the hands held still between the last pump and the release. Only a
 * shake closes a hand on the partner's.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanHandshake {
  /** Parameters. */
  export interface IParams {
    /** The partner's subject id. */
    partner: string;

    /**
     * The shaking hand, the same for both partners; when absent, the dominant
     * hand of the partner whose subject sorts first, or of the offerer.
     */
    hand?: AutoMovieHumanSide;

    /**
     * Pump cycles, a whole number of at least 1; 2 when absent.
     *
     * @minimum 1
     * @multipleOf 1
     */
    count?: number;

    /**
     * This partner's part in the pair's outcome; `shake` when absent. `offer`
     * holds the hand out and takes it back unclasped while the partner
     * `refuse`s, standing or seated without reaching; a `shake` pairs with a
     * `shake`. State both partners' parts together: each partner plans its own
     * part from the shared meeting and does not read the other's.
     */
    outcome?: IAutoMovieMotionHumanHandshake.Outcome;
  }

  /** A partner's part in a handshake's outcome. */
  export type Outcome = "shake" | "offer" | "refuse";
}
