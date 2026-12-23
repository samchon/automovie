import type { IAutoMovieSequenceRenderFrame } from "./IAutoMovieSequenceRenderFrame";
import type { IAutoMovieSequenceRenderPlan } from "./IAutoMovieSequenceRenderPlan";

/**
 * Host I/O for rendering a sequence, or one shot as a sequence of its own. The
 * capture adapter receives the resolved frame sample, including the live shot
 * local time and optional outgoing blend tail; drawing pixels and the cleanup
 * of files, sessions and processes remain the host's job.
 */
export interface IAutoMovieSequenceRenderAdapters {
  /** Capture one resolved sequence frame and return the written frame path. */
  captureFrame: (
    frame: IAutoMovieSequenceRenderFrame,
    plan: IAutoMovieSequenceRenderPlan,
  ) => Promise<string>;

  /** Encode the captured frame sequence and return the encoded output path. */
  encode: (args: string[], outputPath: string) => Promise<string>;
}
