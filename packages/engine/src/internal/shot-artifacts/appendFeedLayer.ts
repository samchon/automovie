import type {
  IAutoMovieSurfaceGraphicLayerFeed,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

import type { IAppendFeedLayerContext } from "./IAppendFeedLayerContext";

/**
 * Check one feed layer: a camera the scene stages other than the shot's own,
 * and an integer height in pixels from 1 to 2048.
 */
export function appendFeedLayer(
  layer: IAutoMovieSurfaceGraphicLayerFeed,
  path: string,
  context: IAppendFeedLayerContext,
  collector: IAutoMovieViolationCollector,
): void {
  if (context.cameras !== undefined && !context.cameras.has(layer.camera))
    collector.push(
      "type",
      `${path}.camera`,
      "feed camera must name a camera the scene stages",
      layer.camera,
    );
  else if (layer.camera === context.camera)
    collector.push(
      "type",
      `${path}.camera`,
      "feed camera must not be the shot's own camera",
      layer.camera,
    );
  if (layer.pixels < 1 || layer.pixels > 2048)
    collector.push(
      "range",
      `${path}.pixels`,
      "feed pixels must be an integer from 1 to 2048",
      layer.pixels,
    );
}
