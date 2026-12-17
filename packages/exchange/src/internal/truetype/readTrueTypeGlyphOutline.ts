import type { IAutoMovieFontSegment } from "@automovie/interface";

import type {
  IReadTrueTypeGlyphOutlineProps,
} from "./IReadTrueTypeGlyphOutlineProps";
import { read } from "./read";

/**
 * Reads closed quadratic `glyf` contours in font units.
 *
 * Implied points follow ISO/IEC 14496-22 §5.3.4. Degenerate pieces are dropped.
 * Composite offsets scale only with `SCALED_COMPONENT_OFFSET` alone. Point
 * matching, cycles and nesting beyond 16 levels throw. Treat cached contours as
 * immutable.
 */
export function readTrueTypeGlyphOutline(
  props: IReadTrueTypeGlyphOutlineProps,
): IAutoMovieFontSegment[][] {
  return read(props, props.glyph, []);
}
