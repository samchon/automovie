import type { AutoMovieEngineRenderMeasureTypes } from "../../render/AutoMovieEngineRenderMeasureTypes";

/**
 * The counts with every pass and the feed measure.
 */
export interface IMeasureRenderPassesResult {
/**
 * Draw calls with every pass added.
 */
  drawCalls: number;

/**
 * Triangles with every pass added.
 */
  triangles: number;

/**
 * Shadow maps the frame renders, one per caster.
 */
  shadowMaps: number;

/**
 * The surface feeds' targets, bytes and passes.
 */
  feeds: AutoMovieEngineRenderMeasureTypes.IFeedResult;
}
