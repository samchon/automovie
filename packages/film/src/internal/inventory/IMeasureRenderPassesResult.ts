import type { IFeedResult } from "./IFeedResult";

export interface IMeasureRenderPassesResult {
  /** One scene including its shadow depth and filtering passes. */
  sceneDraws: number;
  sceneTriangles: number;
  /** Whole frame before the film response. */
  drawCalls: number;
  triangles: number;
  shadowMaps: number;
  feeds: IFeedResult;
}
