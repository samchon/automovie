import type {
  AutoMovieResolvedNumbers,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedSet,
  IAutoMovieStagingMeetingLaw,
} from "@automovie/interface";

/** What the author states of two groups of solids over a time. */
export interface IPairMeeting {
  /** Number of the statement. Where two name the same solids, `compareMeetings` says which one counts. */
  readonly statement: number;

  /** Its stated rank. */
  readonly rank?: number | undefined;
  readonly law: AutoMovieResolvedNumbers<IAutoMovieStagingMeetingLaw>;

  /** Its seconds inside the motion. */
  readonly interval: IAutoMovieMotionInterval;
  readonly a: IAutoMovieResolvedSet;
  readonly b: IAutoMovieResolvedSet;
}
