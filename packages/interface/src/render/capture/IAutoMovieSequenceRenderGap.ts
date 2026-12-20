import type { IAutoMovieSequenceRenderFrame } from "./IAutoMovieSequenceRenderFrame";

/** A gap occupies an output frame without a shot clock. */
export interface IAutoMovieSequenceRenderGap
  extends IAutoMovieSequenceRenderFrame.IFrame {
  shot: null;
  shotTimeSeconds: null;
  blend: null;
}
