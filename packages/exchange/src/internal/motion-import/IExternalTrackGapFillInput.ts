import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Input for filling missing frames in a noisy imported external mocap/video
 * rigid track. Strictly for external capture ingestion — never applied to
 * deterministic authored motions.
 */
export interface IExternalTrackGapFillInput {
  /** Per-frame unit rotations (length F). Invalid slots are ignored. */
  readonly rotations: readonly IAutoMovieQuaternion[];
  /** Per-frame translations in metres (length F). Invalid slots are ignored. */
  readonly translations: readonly IAutoMovieVector3[];
  /** Per-frame boolean validity mask (length F). */
  readonly validMask: readonly boolean[];
  /**
   * Optional moving-average boxcar window length (>= 1). Default 1 performs
   * gap interpolation only without smoothing.
   */
  readonly smoothingWindow?: number;
}
