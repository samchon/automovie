import type {
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/** A candidate's closed hand. */
export interface IHumanGripCandidatesClosed {
  /** The hand's closed angles, clinical degrees. */
  digits: IAutoMovieMotionHumanPosture["joints"];
  /** Each closing digit's end gap to the object, metres, none below `-CONTACT`. */
  gaps: Partial<Record<IAutoMovieMotionHumanGrip.Digit, number>>;
  /** The wrapped part's line in the closed hand's rest frame, from the wrist. */
  line: IAutoMovieMotionHumanGrip.ILine;
}
