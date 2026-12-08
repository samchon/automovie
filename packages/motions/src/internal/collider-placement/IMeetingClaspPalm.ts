import type {
  AutoMovieHumanSide,
  IAutoMovieMotionMeetingKind,
  IAutoMovieMotionMeetingRole,
} from "@automovie/interface";

/** One role's palm at the shared placement. */
export interface IMeetingClaspPalm {
  role: IAutoMovieMotionMeetingRole;
  side: AutoMovieHumanSide;
  surface: IAutoMovieMotionMeetingKind.ISurface;
}
