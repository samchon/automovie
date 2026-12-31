import * as testInputs from "@automovie/config/test-inputs";
import type {
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStagingGoal,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The wish that a frame is at a place in the world at one moment. Its attitude is open. */
export function goalOnPlace(id: string, at: IAutoMovieInstantReference, frame: IAutoMovieFrameReference, place: IAutoMovieVector3, rank?: number): IAutoMovieStagingGoal {
  return testInputs.goalOnPlace(id, at, frame, place, rank);
}
