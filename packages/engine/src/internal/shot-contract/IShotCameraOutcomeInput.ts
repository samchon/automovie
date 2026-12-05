import type {
  IAutoMovieCamera,
  IAutoMovieClip,
  IAutoMovieRealizeShotContractProps,
} from "@automovie/interface";

/** What the camera grade reads from the realization's props. */
export interface IShotCameraOutcomeInput {
  /** The contract's required camera subjects. */
  requiredSubjects: readonly string[];

  /** The staged cameras. */
  cameras: readonly IAutoMovieCamera[];

  /** The shot's live camera id. */
  camera: string;

  /** The shot's camera move, or null for a locked-off camera. */
  cameraMotion: IAutoMovieClip | null;

  /** The raster the camera is graded on, or undefined without one. */
  frameFormat: IAutoMovieRealizeShotContractProps["frameFormat"];
}
