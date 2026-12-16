import type { AutoMovieRecoveryHumanPhotoBreadthField } from "./AutoMovieRecoveryHumanPhotoBreadthField";
import type { IAutoMovieRecoveryHumanPhotoViewBase } from "./IAutoMovieRecoveryHumanPhotoViewBase";

/** A photo of the person facing the camera, whose silhouette shows breadths. */
export interface IAutoMovieRecoveryHumanPhotoFrontView
  extends IAutoMovieRecoveryHumanPhotoViewBase<
    "front",
    AutoMovieRecoveryHumanPhotoBreadthField
  > {}
