import type { IAutoMovieCompilerReference } from "../../../compiler";
import type { IAutoMovieMotionGroundSource } from "../../IAutoMovieMotionGroundSource";
import type { IAutoMovieMotionMovement } from "./IAutoMovieMotionMovement";

/**
 * A load without wheels drawn along the ground by another moving entity, such
 * as a sledge, a log, a harrow or a plough.
 *
 * It trails its leader on a taut draught of constant length and rests on the
 * ground by its own sites. Over a stretch of work one of them goes into the
 * ground instead.
 *
 * @todo Waits for the engine to drive a joint by a track, a law of time,
 *   another coordinate or its own dynamics. Then that source of a joint
 *   replaces this type.
 */
export interface IAutoMovieMotionMovementDrawn {
  /** A drawn load. */
  readonly type: "drawn";

  /** The load. */
  readonly model: IAutoMovieCompilerReference<"model" | "supplied-model">;

  /** The load's site the draught is hooked to. */
  readonly coupling: string;

  /** The movement whose last body draws it. */
  readonly leader: IAutoMovieMotionMovement;

  /** The leader's site the draught runs from. */
  readonly site: string;

  /**
   * Metres of draught between the two sites.
   *
   * @exclusiveMinimum 0
   */
  readonly length: number;

  /** Omission requests the leader's support. Refuse when unavailable. */
  readonly ground?: IAutoMovieMotionGroundSource;

  /**
   * The load's sites that rest on the ground while nothing is in it. Sites on
   * one side lay the load over on that side.
   *
   * @minItems 1
   */
  readonly rests: readonly string[];

  /** The stretches it works the ground, in film order; none when absent. */
  readonly works?: readonly IAutoMovieMotionMovementDrawn.IWork[];
}

/** Parts of {@link IAutoMovieMotionMovementDrawn}. */
export namespace IAutoMovieMotionMovementDrawn {
  /** A stretch with one site in the ground, the load upright over it. */
  export interface IWork {
    /** The film second the site starts to cut. */
    readonly start: number;

    /** The film second it is lifted out, after `start`. */
    readonly end: number;

    /** The site in the ground. */
    readonly site: string;

    /**
     * Metres it works below the surface.
     *
     * @exclusiveMinimum 0
     */
    readonly depth: number;

    /**
     * Metres it is drawn from the first cut to its depth.
     *
     * @exclusiveMinimum 0
     */
    readonly entry: number;
  }
}
