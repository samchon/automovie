import type { IAutoMovieRenderSpec } from "../../cinematics/IAutoMovieRenderSpec";
import type { IAutoMovieVideoSoundTrack } from "./IAutoMovieVideoSoundTrack";

/**
 * One complete frame sequence and its sound tracks for deterministic FFmpeg
 * argument planning. planVideoEncoding requires a whole-frame positive
 * clock and an even raster before any draw; an empty list of tracks disables
 * muxing. The planner returns arguments and never opens paths or starts
 * processes.
 */
export interface IAutoMoviePlanVideoEncodingProps {
  /** The output raster, rate and encoding. */
  spec: IAutoMovieRenderSpec;

  /** Running time in seconds. */
  durationSeconds: number;

  /** Folder of the files `AutoMovieRenderMedia.describeFrames` names for the frame count. */
  frameDir: string;

  /** The video file FFmpeg writes. */
  outputPath: string;

  /** The complete sound tracks to mux, in the order of the file; empty for none. */
  audio: readonly IAutoMovieVideoSoundTrack[];
}
