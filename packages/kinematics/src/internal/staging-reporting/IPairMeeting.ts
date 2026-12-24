import type {
  AutoMovieResolvedNumbers,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedSet,
  IAutoMovieStagingMeetingLaw,
} from "@automovie/interface";

/** What the author states of two groups of solids over a time. */
export interface IPairMeeting {
  /** Number of the statement. The later one counts where two name the same solids. */
  readonly statement: number;
  readonly law: AutoMovieResolvedNumbers<IAutoMovieStagingMeetingLaw>;

  /** Its seconds inside the motion. */
  readonly interval: IAutoMovieMotionInterval;
  readonly a: IAutoMovieResolvedSet;
  readonly b: IAutoMovieResolvedSet;
}
