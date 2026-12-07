import type {
  IAutoMovieCameraIntent,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface ICompilePerformShotFocusPullResult {
  focus: IAutoMovieVector3;
  focusPull: NonNullable<IAutoMovieCameraIntent["focusPull"]>;
}
