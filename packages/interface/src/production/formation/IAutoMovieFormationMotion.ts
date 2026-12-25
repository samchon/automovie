import type { IAutoMoviePopulationLayout } from "../population/IAutoMoviePopulationLayout";
import type { IAutoMovieFormationMotionState } from "./IAutoMovieFormationMotionState";

/** One cue that moves a population as a unit. */
export interface IAutoMovieFormationMotion {
  /** Stable cue id, unique inside one shot. */
  id: string;

  /** Id of the population. */
  formation: string;

  /**
   * Name of the motion that the members repeat during this cue. One that is given
   * to be played once, as a fall, begins with the cue and then holds its last
   * pose, also after the cue, until a cue names another motion.
   *
   * Omitted, each model repeats the first motion that is given for it. A name
   * that a model does not have is told, and its members repeat the first one.
   */
  motion?: string;

  /**
   * The arrangement this unit is in when the cue ends.
   *
   * Each member interpolates from the previous completed arrangement to this
   * target in the unit frame; the first layout cue starts at its design slot.
   * Completed targets remain between cues, and a later layout cue uses that
   * retained arrangement as its origin.
   *
   * A member for which the layout has no place, as one past the last stated
   * place, stays where it is.
   *
   * Omitted, sampling retains the preceding layout state, or the design
   * arrangement if none was authored.
   */
  layout?: IAutoMoviePopulationLayout;

  /** Inclusive shot-local cue start. */
  start: number;

  /** Exclusive shot-local cue end. */
  end: number;

  /** State at cue start. */
  from: IAutoMovieFormationMotionState;

  /** State at cue end. */
  to: IAutoMovieFormationMotionState;

  /** Deterministic interpolation curve. */
  easing: "linear" | "easeIn" | "easeOut" | "easeInOut" | "step";
}
