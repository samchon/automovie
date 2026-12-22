import { GAZE_CHANNELS as internalGAZE_CHANNELS } from "../internal/gaze-aim/GAZE_CHANNELS";
import { GAZE_PRESET_CHANNELS as internalGAZE_PRESET_CHANNELS } from "../internal/gaze-aim/GAZE_PRESET_CHANNELS";
import { dropGazeWeights as internalDropGazeWeights } from "../internal/gaze-aim/dropGazeWeights";

/** Shared gaze aim operations. */
export namespace AutoMovieGeometryGazeAimOperations {
  /** Remove from a face's weights the gaze that the eye bones have taken over. */
  export const dropGazeWeights = internalDropGazeWeights;
  export const GAZE_PRESET_CHANNELS = internalGAZE_PRESET_CHANNELS;
  export const GAZE_CHANNELS = internalGAZE_CHANNELS;
}
