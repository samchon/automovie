import type { IAutoMovieMotionHumanPartSwim } from "../../../command/IAutoMovieMotionHumanPartSwim";
import type { IAutoMovieMotionManner } from "../../../profile/IAutoMovieMotionManner";
import type { IAutoMovieMotionHumanSwimStroke } from "./IAutoMovieMotionHumanSwimStroke";

/**
 * Parameters for surface swimming, treading, floating and an authored falter on
 * one horizontal water plane. Append the action with the motions chain's
 * `swim`.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanSwim {
  /** One surface action and its optional water level, timing and heading. */
  export interface IParams {
    /** The authored stroke or surface outcome. */
    kind: IAutoMovieMotionHumanSwim.Kind;

    /**
     * Water height in world metres. When omitted, use the entry root height
     * plus the body's chest height.
     */
    water?: number;

    /**
     * Number of cycles, a positive integer. A `falter` has one nonrepeating
     * cycle, so its count is one.
     *
     * @exclusiveMinimum 0
     */
    count: number;

    /**
     * Performance timing. A pace of 1.5 plays each cycle in two thirds of its
     * neutral time and preserves the trajectory distance. Butterfly requires
     * the neutral effective tempo, preserving its measured V50 cadence.
     */
    manner?: IAutoMovieMotionManner;

    /**
     * Heading change over the full dog-paddle trajectory, in degrees relative to
     * the entry heading, from -90 to 90. Positive values turn toward the left.
     * Omit for a straight trajectory. The other actions accept only zero.
     *
     * @minimum -90
     * @maximum 90
     */
    turn?: number;

    /**
     * One cycle of a swimmer who stays upright in place: its period and the
     * joints that move. Omit it for `treadWater` to use a measured eggbeater
     * kick with sculling hands. Omit it for every other action, whose stroke
     * has its own cycle.
     */
    rhythm?: IAutoMovieMotionHumanPartSwim.IRhythm;
  }

  /**
   * Surface action. `dogPaddle` advances with alternating arm pulls and kicks.
   * `treadWater` stays in place upright. `falter` briefly loses its rhythm,
   * dips, and reaches a breathing cue in place. Follow it with an authored
   * recovery such as `float` or `treadWater`.
   */
  export type Kind =
    | "treadWater"
    | "frontCrawl"
    | "dogPaddle"
    | "falter"
    | IAutoMovieMotionHumanSwimStroke.Name;

  /** One waterline review sample of a surface swim. */
  export interface IWaterline {
    /** The film second sampled. */
    time: number;

    /** The mouth's height above the water plane, metres; negative is under. */
    mouth: number;

    /** The pelvis's depth below the water plane, metres. */
    pelvis: number;

    /**
     * The trunk's pitch from horizontal, hips to chest, degrees: 90 upright, 0
     * lying level.
     */
    pitch: number;
  }
}
