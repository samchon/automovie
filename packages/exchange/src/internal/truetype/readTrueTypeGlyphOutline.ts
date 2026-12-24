import type { IAutoMovieFontSegment } from "@automovie/interface";

import type { IGlyphOutline } from "./IGlyphOutline";
import type {
  IReadTrueTypeGlyphOutlineProps,
} from "./IReadTrueTypeGlyphOutlineProps";
import { quadratics } from "./quadratics";
import { read } from "./read";

/**
 * Reads closed quadratic `glyf` contours in font units.
 *
 * Implied points follow ISO/IEC 14496-22 §5.3.4. Degenerate pieces are dropped.
 * Composite offsets scale only with `SCALED_COMPONENT_OFFSET` alone. A glyph that
 * cannot be read is empty and told. Treat cached contours as immutable.
 */
export function readTrueTypeGlyphOutline(
  props: IReadTrueTypeGlyphOutlineProps,
): IAutoMovieFontSegment[][] {
  const cached: IAutoMovieFontSegment[][] | undefined = props.cache.get(
    props.glyph,
  );
  if (cached !== undefined) return cached;
  const { points, ends }: IGlyphOutline = read(props, props.glyph);
  const contours: IAutoMovieFontSegment[][] = [];
  let first: number = 0;
  for (const last of ends) {
    const segments: IAutoMovieFontSegment[] = quadratics(
      points.slice(first, last + 1),
    );
    if (segments.length > 0) contours.push(segments);
    first = last + 1;
  }
  props.cache.set(props.glyph, contours);
  return contours;
}
