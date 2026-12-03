import { IAutoMovieBeatEndState } from "@automovie/interface";

/** The end state of one beat and the opening state of the next. */
export interface IBeatBoundary {
  end: IAutoMovieBeatEndState;
  opening: IAutoMovieBeatEndState;
}
