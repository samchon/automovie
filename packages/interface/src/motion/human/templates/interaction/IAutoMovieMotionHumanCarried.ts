import type { AutoMovieHumanoidBone } from "../../../../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieMotionHumanCarriedDrag } from "./IAutoMovieMotionHumanCarriedDrag";
import type { IAutoMovieMotionHumanCarriedLift } from "./IAutoMovieMotionHumanCarriedLift";

/**
 * Being carried by another person: on the back, in the arms or over a shoulder.
 *
 * `borne` is the carried person's action and `bearing` the carrier's, which the
 * carrier performs over their own, such as a walk. Both take the same carry and
 * the same seconds. Whatever the carrier does takes the carried person along.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanCarried {
  /** Parameters of being carried. */
  export interface IParams {
    /** The carrier's subject id. */
    partner: string;

    /** The carrier's bone the body goes with; the upper chest when absent. */
    on?: AutoMovieHumanoidBone;

    /** Seconds carried. */
    hold: number;
  }

  /** A named way one person carries another. */
  export type Carry =
    | "piggyback"
    | "cradle"
    | "overShoulder"
    | "supported"
    | "supportedLeft"
    | "waistLift"
    | "overheadLift"
    | "shoulders"
    | "twoHandSeat"
    | "twoHandSeatRight"
    | "fourHandSeat"
    | "fourHandSeatRight"
    | IAutoMovieMotionHumanCarriedDrag.Name;

  /** Parameters of being carried in a named carry. */
  export interface IBorne extends IAutoMovieMotionHumanCarriedLift.IParams {
    /** The carrier's subject id; never the carried person's own. */
    partner: string;

    /** The carry; `piggyback` when absent. */
    carry?: IAutoMovieMotionHumanCarried.Carry;

    /** Seconds carried, more than none; 2 when absent. */
    hold?: number;

    /**
     * Kilograms the carried person carries besides their body (a pack, gear),
     * at least 0, which the carrier bears too; none when absent.
     *
     * @minimum 0
     */
    mass?: number;

    /**
     * A second helper's subject id, on the carry's other side
     * (a supported walk between two helpers); none when absent.
     */
    with?: string;
  }

  /** Parameters of the carrier's hold in a named carry. */
  export interface IBearing extends IAutoMovieMotionHumanCarriedLift.IParams {
    /** The carry; `piggyback` when absent. */
    carry?: IAutoMovieMotionHumanCarried.Carry;

    /**
     * The carried person's subject id: the hands hold the carry's regions of
     * that body, which performs `borne` with the same parameters.
     */
    of: string;

    /**
     * Kilograms the carried person carries besides their body, at least 0, as
     * their `borne` states it; none when absent.
     *
     * @minimum 0
     */
    mass?: number;

    /**
     * The other helper's subject id when two helpers carry one person: this one
     * is the second when its carry is the other side's; none when absent.
     */
    beside?: string;

    /** Seconds held, more than none; 2 when absent. */
    hold?: number;
  }
}
