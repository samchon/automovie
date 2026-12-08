import type {
  IAutoMovieIntent,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPlaying,
  IAutoMovieMotionHumanSegment,
  IAutoMovieScheduleEntry,
} from "@automovie/interface";

import type { HumanMeetingIndex } from "../../human-performance-reading/human-performance-meeting/HumanMeetingIndex";

/** What a context is built from. */
export interface IProps {
  /** The intent placed. */
  intent: IAutoMovieIntent;

  /** Its performer. */
  person: IAutoMovieMotionHumanSegment.IPerson;

  /** Its playing. */
  playing: IAutoMovieMotionHumanPlaying;

  /** Its resolved parameters. */
  params: object;

  /** The state it enters from. */
  entry: IAutoMovieMotionHumanEntryState;

  /** The film second of its time zero. */
  start: number;

  /** The schedule placed so far. */
  entries: readonly IAutoMovieScheduleEntry[];

  /** The action it follows, or rides. */
  previous: IAutoMovieMotionHumanSegment | undefined;

  /** Whether it rides that action. */
  over: boolean;

  /** The performance's meeting records, indexed. */
  meetings: HumanMeetingIndex;
}
