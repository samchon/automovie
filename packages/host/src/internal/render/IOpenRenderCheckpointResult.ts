import type { AutoMovieHostRender } from "../../render/AutoMovieHostRender";

export interface IOpenRenderCheckpointResult {
  session: AutoMovieHostRender.IRenderVideoSession;
  receipt: IReceipt;
  /** Why this session draws live without reading or writing a checkpoint. */
  refusal?: string;
}

interface IReceipt {
  directory: string;
  identity: string;
  reusedFrames: number[];
  /** The subset read from an earlier input generation, in clock order. */
  inheritedFrames: number[];
  retainedFrames: number[];
  /** Stored files that could not be used, where each lies now and why. */
  redrawn: { file: string; reason: string }[];
}
