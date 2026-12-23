import type { IAutoMovieSequenceRenderFrame } from "./IAutoMovieSequenceRenderFrame";

/** A single play or the incoming play of an overlap. */
export interface IAutoMovieSequenceRenderPlay
  extends IAutoMovieSequenceRenderFrame.IFrame {
  /** Incoming throughout an overlap, even while the outgoing beat is live. */
  shot: string;
  /** Shot-local seconds of this play. */
  shotTimeSeconds: number;
  /** Outgoing tail while two plays overlap. */
  blend: IAutoMovieSequenceRenderFrame.IOutgoingBlend | null;
  /**
   * Every play of this frame from the bottom to the top. Present when more
   * than two overlap or a layer has an active clip, and `blend` is then null.
   */
  layers?: IAutoMovieSequenceRenderFrame.ILayer[];
}
