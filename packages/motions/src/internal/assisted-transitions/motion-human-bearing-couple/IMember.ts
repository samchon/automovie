import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformerReader,
} from "@automovie/interface";

/**
 * A member of the cast: its body, and how another role reads it.
 */
export interface IMember {
  body: IAutoMovieMotionHumanBody;
  reader?: IAutoMovieMotionHumanPerformerReader;
}
