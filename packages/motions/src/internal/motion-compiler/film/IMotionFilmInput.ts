import type {
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieScheduleCue,
} from "@automovie/interface";

/** A film's input after every declared cue track became film seconds. */
export interface IMotionFilmInput
  extends Omit<IAutoMovieMotionHumanPerformance.IInput, "cues" | "performers"> {
  performers: IAutoMovieMotionHumanPerformer[];
  /** The instants of each track, by track name. */
  readonly cues?: Readonly<Record<string, readonly IAutoMovieScheduleCue[]>>;
}
