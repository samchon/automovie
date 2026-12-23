import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanDance } from "./IAutoMovieMotionHumanDance";

/**
 * Classical ballet on the beat clock: the five positions of the feet with a
 * plié or a relevé, the pirouette from fourth on demi-pointe en dehors or en
 * dedans, and the grand jeté with its split at the flight's apex. The turnout
 * is the hip's external rotation and is refused beyond the hip's range; a split
 * beyond the hips' flexion and extension is refused too.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanBallet {
  /** The steps. */
  export type Kind = "position" | "pirouette" | "grandJete";

  /** What the legs do in a position, on alternate beats. */
  export type Movement = "hold" | "plie" | "releve";

  /**
   * Which way a pirouette turns: away from the supporting leg (en dehors) or
   * toward it (en dedans).
   */
  export type Direction = "enDehors" | "enDedans";

  /** Parameters. */
  export interface IParams {
    /** The step. */
    kind: Kind;

    /**
     * The position of the feet, a whole number from 1 to 5; first when absent.
     *
     * @minimum 1
     * @maximum 5
     * @multipleOf 1
     */
    position?: number;

    /** What the legs do in the position; `plie` when absent. */
    movement?: Movement;

    /**
     * Each foot's turn out, the hip's external rotation, degrees, at least 0.
     * Refused beyond the hip's range.
     *
     * @minimum 0
     */
    turnout: number;

    /** A pirouette's whole turns, 1 or 2; 1 when absent. */
    turns?: number;

    /** A pirouette's direction; `enDehors` when absent. */
    direction?: Direction;

    /**
     * A grand jeté's split at the apex, the front hip's flexion plus the back
     * hip's extension, degrees, positive. A grand jeté states it, and it is
     * refused beyond the hips' range.
     *
     * @exclusiveMinimum 0
     */
    split?: number;

    /**
     * The working leg: the one in front in a position, raised in a pirouette,
     * leading a jeté; the dominant foot when absent.
     */
    side?: AutoMovieHumanSide;

    /**
     * Beats per minute, positive.
     *
     * @exclusiveMinimum 0
     */
    bpm: number;

    /**
     * How many beats a position is danced over, a whole number of at least 1.
     *
     * @minimum 1
     * @multipleOf 1
     */
    count: number;

    /** A cue track to lock the beats to, as the dance law's. */
    lock?: IAutoMovieMotionHumanDance.IParams["lock"];
  }
}
