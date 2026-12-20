import type { IAutoMovieSequenceRenderFrame } from "./IAutoMovieSequenceRenderFrame";

/** A single play or the incoming play of an overlap. */
export interface IAutoMovieSequenceRenderPlay
  extends IAutoMovieSequenceRenderFrame.IFrame {
  /** Incoming throughout an overlap, even while the outgoing beat is live. */
  shot: string;
  /** Shot-local seconds of this play. */
  shotTimeSeconds: number;
  /** Outgoing tail during an overlap. */
  blend: IAutoMovieSequenceRenderFrame.IOutgoingBlend | null;
}
