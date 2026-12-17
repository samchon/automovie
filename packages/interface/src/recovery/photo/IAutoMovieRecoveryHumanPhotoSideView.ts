import type { AutoMovieRecoveryHumanPhotoDepthField } from "./AutoMovieRecoveryHumanPhotoDepthField";
import type { IAutoMovieRecoveryHumanPhotoViewBase } from "./IAutoMovieRecoveryHumanPhotoViewBase";

/** A photo of the person in profile, whose silhouette shows depths. */
export interface IAutoMovieRecoveryHumanPhotoSideView
  extends IAutoMovieRecoveryHumanPhotoViewBase<
    "side",
    AutoMovieRecoveryHumanPhotoDepthField
  > {}
