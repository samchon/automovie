import type {
  IAutoMovieMotionHumanPerformance,
  IAutoMovieScheduleCue,
} from "@automovie/interface";

/** A film's input after every declared cue track became film seconds. */
export interface IMotionFilmInput
  extends Omit<IAutoMovieMotionHumanPerformance.IInput, "cues"> {
  /** The instants of each track, by track name. */
  readonly cues?: Readonly<Record<string, readonly IAutoMovieScheduleCue[]>>;
}
