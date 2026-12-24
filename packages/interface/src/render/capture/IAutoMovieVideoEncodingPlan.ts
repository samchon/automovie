import type { IAutoMovieProductionFrameRate } from "../../production/timeline/IAutoMovieProductionFrameRate";
import type { IAutoMovieVideoSoundTrack } from "./IAutoMovieVideoSoundTrack";

/**
 * Admitted frame count and FFmpeg arguments for a host to execute.
 * planVideoEncoding returns this only after clock and raster checks;
 * the argument vector does not establish that the files exist or that encoding
 * succeeded.
 */
export interface IAutoMovieVideoEncodingPlan {
  /** Frames the clock holds. */
  frameCount: number;

  /** Exact positive rate selected for the input and encoded video clocks. */
  frameRate: IAutoMovieProductionFrameRate;

  /** The sound tracks muxed, in the order of the file; empty for a silent format. */
  audio: readonly IAutoMovieVideoSoundTrack[];

  /** FFmpeg's arguments. */
  args: string[];
}
