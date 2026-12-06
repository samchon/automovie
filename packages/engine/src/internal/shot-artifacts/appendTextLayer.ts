import type { IAutoMovieSurfaceGraphicLayerText, IAutoMovieViolationCollector } from "@automovie/interface";
import { validateColor } from "../validation-diagnostics/validateColor";

/**
 * Check one text layer's own fields: an optional font id the shot lists,
 * nonempty text, a positive em size in face heights, a valid colour, and an
 * optional positive line height. Whether the font maps every code point and the
 * text fits its box is the layout's check, because only the decoded font
 * knows.
 */
export function appendTextLayer(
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
  validateColor(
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
