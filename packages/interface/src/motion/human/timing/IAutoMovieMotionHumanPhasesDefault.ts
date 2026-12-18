import type { IAutoMovieMotionHumanDefault } from "../authoring/IAutoMovieMotionHumanDefault";

/**
 * A quantity default as the performer has it, with the production's override
 * applied. A phase's default is in seconds. The default keeps its source.
 *
 * @example
 *   // Turn a knob for the default duration of a turn.
 *   const turning = { name: "turning", length: { type: "default", key: "drive.turn" } };
 */
export interface IAutoMovieMotionHumanPhasesDefault {
  /** The variant's tag. */
  type: "default";

  /** The default. */
  key: IAutoMovieMotionHumanDefault.Key;

  /**
   * The mass held, for a default that changes with the load.
   *
   * @unit kg
   * @minimum 0
   */
  load?: number;

  /**
   * How many times, or what part of, the default to take; it may exceed 1.
   * The whole when absent.
   *
   * @exclusiveMinimum 0
   */
  share?: number;
}
