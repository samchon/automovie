import type { IAutoMovieSpace } from "@automovie/interface";

/** Population counts and ground geometry that feed simulation measurement. */
export interface IMeasureRenderInventoryPopulation {
  triangles: number;
  vertices: number;
  drawCalls: number;
  space: IAutoMovieSpace | null;
  groundBytes: number;
  instanceSlots: number;
  instanceChunks: number;
  simulatedNodes: number;
}
