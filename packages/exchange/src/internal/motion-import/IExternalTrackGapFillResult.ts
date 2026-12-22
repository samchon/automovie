import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Gap-filled external capture track with one rotation and translation per frame. */
export interface IExternalTrackGapFillResult {
  readonly rotations: readonly IAutoMovieQuaternion[];
  readonly translations: readonly IAutoMovieVector3[];
}
