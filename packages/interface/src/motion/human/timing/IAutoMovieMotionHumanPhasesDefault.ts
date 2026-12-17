import type { IAutoMovieMotionHumanDefault } from "../authoring/IAutoMovieMotionHumanDefault";

/**
 * A phase as long as a duration default lasts on the performer, with the
 * production's override applied. The default keeps its source.
 *
 * @example
 *   // Turn a knob for the default duration of a turn.
 *   const turning = { name: "turning", length: { type: "default", key: "drive.turn" } };
 */
export interface IAutoMovieMotionHumanPhasesDefault {
  /** The variant's tag. */
  type: "default";

  /** The default, whose unit is seconds. */
  key: IAutoMovieMotionHumanDefault.Key;
}
