import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanHandover } from "./IAutoMovieMotionHumanHandover";

/**
 * Taking a prop a giver holds out: the receiver's half of a handover.
 *
 * The free hand closes on the offered grip no earlier than the giver holds it
 * there, keeps still while the giver lets go and brings the prop upright in
 * front of the body, the elbow at the side. The rest of the body keeps its
 * entered posture, and a seated receiver may lean over the seat to reach.
 *
 * Outcomes: `transfer` as above; `withdraw`, the hand stops short as the offer
 * is pulled back, and returns empty; `decline`, the hand stays where it is.
 *
 * Events, in a transfer only: `gripClosed` when the fingers close on the prop,
 * also the plan's contact, and `taken` at the end. The hand grips the prop from
 * `gripClosed` and holds it afterwards. A withdrawn or declined offer leaves
 * the hand empty, so the receiver publishes neither event and no contact, and
 * no cue can read a handover that never happened: a withdrawn offer's receiver
 * publishes `stopped` when its hand stops short, a declined one nothing.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanReceive {
  /** Parameters. */
  export interface IParams {
    /** The offered prop's subject id. */
    prop: string;

    /** The giver's subject id. */
    partner: string;

    /** The prop's grip affordance taken. */
    handle: string;

    /** The receiver's taking hand; the receiver's dominant hand when absent. */
    hand?: AutoMovieHumanSide;

    /** The giver's holding hand; the giver's dominant hand when absent. */
    giverHand?: AutoMovieHumanSide;

    /** The prop's mass, kilograms; 0.09 when absent. */
    mass?: number;

    /** How the handover ends; `transfer` when absent. */
    outcome?: IAutoMovieMotionHumanHandover.Outcome;
  }
}
