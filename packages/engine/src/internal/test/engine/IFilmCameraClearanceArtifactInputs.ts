import type {
  IAutoMoviePerformedShotSuccess,
  IAutoMovieStagedSetSuccess,
} from "@automovie/interface";


/** Existing successful performance and staged set for artifact identity assertions. */
export interface IFilmCameraClearanceArtifactInputs {
  /** The original accepted performed shot. */
  performed: IAutoMoviePerformedShotSuccess;

  /** The same original resolved set. */
  clearStage: IAutoMovieStagedSetSuccess;
}
