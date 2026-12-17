import type { AutoMovieQuadrupedLimb } from "./AutoMovieQuadrupedLimb";
import type { IAutoMovieMotionLegged } from "./IAutoMovieMotionLegged";

/**
 * Parameters of the acts of a halted horse (`AutoMovieMotionEquine`).
 *
 * Lengths are metres, angles degrees and times film seconds.
 */
export namespace IAutoMovieMotionEquine {
  /** The horse, its gait table, its body and its ground. */
  export type ISubject = Omit<IAutoMovieMotionLegged.IPose, "keys" | "shakes">;

  /** The phases every act shares: it starts and ends standing square. */
  export interface IPhases extends ISubject {
    /** Film second the act starts. */
    start: number;

    /**
     * Seconds of entry.
     *
     * @exclusiveMinimum 0
     */
    entry: number;

    /**
     * Seconds held.
     *
     * @exclusiveMinimum 0
     */
    hold: number;

    /**
     * Seconds of exit.
     *
     * @exclusiveMinimum 0
     */
    exit: number;
  }

  /** An act of one side. */
  export interface ISided extends IPhases {
    /** The side, as the horse has it. */
    side: "left" | "right";
  }

  /** An act of one limb. */
  export interface ILimbed extends IPhases {
    /** The limb. */
    limb: AutoMovieQuadrupedLimb;
  }

  /** Bucks one after another, the fore hooves planted. */
  export interface IBuck extends IPhases {
    /**
     * How many bucks share the hold; 1 when absent.
     *
     * @minimum 1
     * @multipleOf 1
     */
    count?: number;
  }

  /** A fore hoof pawing. */
  export interface IPaw extends ISided {
    /**
     * The scraping strokes that share the hold.
     *
     * @minimum 1
     * @multipleOf 1
     */
    strokes: number;
  }

  /** A held carriage of the neck and head. */
  export interface ICarry extends IPhases {
    /**
     * Lowered toward horizontal in a doze, raised with the muzzle up for the
     * flehmen, or stretched forward in a yawn.
     */
    carriage: Carriage;
  }

  /** A held carriage's name. */
  export type Carriage = "doze" | "flehmen" | "yawn";

  /** The tail carried, or swished over the hold. */
  export interface ITail extends IPhases {
    /** Raised, clamped down, or swishing from side to side. */
    carriage: "raised" | "clamped" | "swish";
  }

  /** The horse lying on its chest or a side. */
  export interface ILie extends IPhases {
    /** The side it rolls onto; it stays on its chest when absent. */
    side?: "left" | "right";
  }
}
