import type {
  IAutoMovieSurfaceGraphic,
  IAutoMovieSurfaceGraphicLayer,
  IAutoMovieSurfaceGraphicLayerFeed,
  IAutoMovieSurfaceGraphicLayerText,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

import { AutoMovieEngineValidation } from "../../validation/AutoMovieEngineValidation";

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
    AutoMovieEngineValidation.validateColor(graphic.background, `${path}.background`, collector);

  graphic.layers.forEach(
    (layer: IAutoMovieSurfaceGraphicLayer, index: number): void => {
      const layerPath: string = `${path}.layers[${index}]`;
      appendBox(layer, layerPath, collector);
      if (layer.kind === "rect")
        AutoMovieEngineValidation.validateColor(layer.color, `${layerPath}.color`, collector);
      else if (layer.kind === "text")
        appendTextLayer(layer, layerPath, context.fonts, collector);
      else if (layer.kind === "feed")
        appendFeedLayer(layer, layerPath, context, collector);
    },
  );
}

/**
 * Check one text layer's own fields: an optional font id the shot lists,
 * nonempty text, a positive em size in face heights, a valid colour, and an
 * optional positive line height. Whether the font maps every code point and the
 * text fits its box is the layout's check, because only the decoded font
 * knows.
 */
function appendTextLayer(
  layer: IAutoMovieSurfaceGraphicLayerText,
  path: string,
  fonts: ReadonlySet<string> | undefined,
  collector: IAutoMovieViolationCollector,
): void {
  if (layer.font !== undefined) {
    if (layer.font.trim().length === 0)
      collector.push(
        "type",
        `${path}.font`,
        "text layer font must be a nonblank id when given",
        layer.font,
      );
    else if (fonts !== undefined && !fonts.has(layer.font))
      collector.push(
        "type",
        `${path}.font`,
        "text layer font must name a font source the shot lists",
        layer.font,
      );
  }
  if (layer.text.length === 0)
    collector.push(
      "type",
      `${path}.text`,
      "text layer text must be a nonempty string",
      layer.text,
    );
  collector.positive(
    `${path}.size`,
    layer.size,
    "text layer size (face heights)",
  );
  AutoMovieEngineValidation.validateColor(
    layer.color,
    `${path}.color`,
    collector,
  );
  if (layer.lineHeight !== undefined)
    collector.positive(
      `${path}.lineHeight`,
      layer.lineHeight,
      "text line height",
    );
}

/**
 * Check one layer's face-fraction box: a negative corner, a nonpositive size
 * and an edge past the face's right or bottom each raise their own finding.
 */
function appendBox(
  layer: IAutoMovieSurfaceGraphicLayer.IBox,
  path: string,
  collector: IAutoMovieViolationCollector,
): void {
  for (const axis of [
    "x",
    "y",
  ] satisfies (keyof IAutoMovieSurfaceGraphicLayer.IBox)[])
    collector.range(`${path}.${axis}`, layer[axis], 0, 1, `layer ${axis}`);
  for (const size of [
    "width",
    "height",
  ] satisfies (keyof IAutoMovieSurfaceGraphicLayer.IBox)[])
    collector.positive(`${path}.${size}`, layer[size], `layer ${size}`);
  for (const [corner, size] of [
    ["x", "width"],
    ["y", "height"],
  ] satisfies [
    keyof IAutoMovieSurfaceGraphicLayer.IBox,
    keyof IAutoMovieSurfaceGraphicLayer.IBox,
  ][]) {
    const start: number = layer[corner];
    const extent: number = layer[size];
    if (start + extent > 1)
      collector.push(
        "range",
        `${path}.${size}`,
        `layer ${corner} + ${size} must be at most 1, but was ${start + extent}`,
        extent,
      );
  }
}

/**
 * Check one feed layer: a camera the scene stages other than the shot's own,
 * and an integer height in pixels from 1 to 2048.
 */
function appendFeedLayer(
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

interface IAppendSurfaceGraphicArtifactContext {
  /**
   * Ids of the shot's font sources; absent, the font id is not resolved.
   */
  fonts?: ReadonlySet<string>;

  /**
   * Ids of the scene's cameras; absent, the feed camera is not resolved.
   */
  cameras?: ReadonlySet<string>;

  /**
   * The shot's own camera, which no feed may show.
   */
  camera?: string;
}

interface IAppendFeedLayerContext {
  cameras?: ReadonlySet<string>;
  camera?: string;
}
