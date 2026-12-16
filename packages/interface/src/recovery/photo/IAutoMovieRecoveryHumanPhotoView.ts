import type { IAutoMovieRecoveryHumanPhotoFrontView } from "./IAutoMovieRecoveryHumanPhotoFrontView";
import type { IAutoMovieRecoveryHumanPhotoSideView } from "./IAutoMovieRecoveryHumanPhotoSideView";

/** One photo of the person, discriminated by the direction faced. */
export type IAutoMovieRecoveryHumanPhotoView =
  | IAutoMovieRecoveryHumanPhotoFrontView
  | IAutoMovieRecoveryHumanPhotoSideView;
