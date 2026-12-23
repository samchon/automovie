import type { IAutoMovieSequenceRenderFrame } from "./IAutoMovieSequenceRenderFrame";
import type { IAutoMovieSequenceRenderPlan } from "./IAutoMovieSequenceRenderPlan";

/** The outcome of rendering a sequence through injected host I/O. */
export interface IAutoMovieSequenceRenderResult
  extends IAutoMovieSequenceRenderResult.ICapture {
  /** Path to the encoded video. */
  output: string;
}

/** What a render holds before its video is encoded. */
export namespace IAutoMovieSequenceRenderResult {
  /** The frames captured so far: all of them, or those before a failure. */
  export interface ICapture {
    /** Number of captured frames. */
    frameCount: number;

    /** Global output sample times of the captured frames. */
    times: number[];

    /** Captured frame samples in encode order. */
    frames: IAutoMovieSequenceRenderFrame[];

    /** Directory passed through the manifest for frame files. */
    frameDir: string;

    /** Ffmpeg input pattern for the captured frame sequence. */
    inputPattern: string;

    /** Exact ffmpeg argument vector for the encode adapter. */
    ffmpegArgs: string[];

    /** The deterministic sequence manifest that drove capture. */
    plan: IAutoMovieSequenceRenderPlan;
  }
}
