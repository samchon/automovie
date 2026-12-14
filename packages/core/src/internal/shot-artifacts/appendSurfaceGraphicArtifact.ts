import type {
  IAutoMovieSurfaceGraphic,
  IAutoMovieSurfaceGraphicLayer,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

import { validateColor } from "../validation-diagnostics/validateColor";
import type { IAppendSurfaceGraphicArtifactContext } from "./IAppendSurfaceGraphicArtifactContext";
import { appendBox } from "./appendBox";
import { appendFeedLayer } from "./appendFeedLayer";
import { appendTextLayer } from "./appendTextLayer";

/**
 * Append the findings of one surface graphic at `path`: its emission, its
 * background and every layer with its face-fraction box.
 *
 * An emissive luminance must be nonnegative; a background is `null`
 * or a valid linear colour. A layer box needs finite `x` and `y` of at least
 * zero, positive `width` and `height`, and `x + width` and `y + height` of at
 * most one, so every layer stays on its face. A `rect` needs a valid colour; a
 * `text` needs nonempty text, a positive size and a valid colour; if given, its
 * font id must be nonblank and belong to `context.fonts` when the caller
 * supplies that set. Whether an image resolves to a carried or a registered
 * project image is texture closure's check, because only it holds the asset
 * ledger.
 */
export function appendSurfaceGraphicArtifact(
  graphic: IAutoMovieSurfaceGraphic,
  path: string,
  collector: IAutoMovieViolationCollector,
  context: IAppendSurfaceGraphicArtifactContext = {},
): void {
  if (graphic.emission.kind === "emissive")
    collector.range(
      `${path}.emission.luminance`,
      graphic.emission.luminance,
      0,
      Infinity,
      "emissive luminance (cd/m²)",
    );

  if (graphic.background !== null)
    validateColor(graphic.background, `${path}.background`, collector);

  graphic.layers.forEach(
    (layer: IAutoMovieSurfaceGraphicLayer, index: number): void => {
      const layerPath: string = `${path}.layers[${index}]`;
      appendBox(layer, layerPath, collector);
      if (layer.kind === "rect")
        validateColor(layer.color, `${layerPath}.color`, collector);
      else if (layer.kind === "text")
        appendTextLayer(layer, layerPath, context.fonts, collector);
      else if (layer.kind === "feed")
        appendFeedLayer(layer, layerPath, context, collector);
    },
  );
}
