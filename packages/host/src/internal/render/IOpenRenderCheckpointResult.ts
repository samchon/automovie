import type { AutoMovieHostRender } from "../../render/AutoMovieHostRender";

export interface IOpenRenderCheckpointResult {
  session: AutoMovieHostRender.IRenderVideoSession;
  receipt: IReceipt;
}

interface IReceipt {
  directory: string;
  identity: string;
  reusedFrames: number[];
  retainedFrames: number[];
}
