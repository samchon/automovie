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
   * Every play of this frame in the order of the edit. Present exactly when
   * more than two overlap, and `blend` is then null.
   */
  layers?: IAutoMovieSequenceRenderFrame.ILayer[];
}
