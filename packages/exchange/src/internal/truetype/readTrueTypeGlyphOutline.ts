import type { IAutoMovieFontSegment } from "@automovie/interface";

import type { IGlyphOutline } from "./IGlyphOutline";
import type { IOutlinePoint } from "./IOutlinePoint";
import type {
  IReadTrueTypeGlyphOutlineProps,
} from "./IReadTrueTypeGlyphOutlineProps";
import { quadratics } from "./quadratics";
import { read } from "./read";

/**
 * Reads closed quadratic `glyf` contours in font units.
 *
 * Implied points follow ISO/IEC 14496-22 §5.3.4. Degenerate pieces are dropped.
 * Composite offsets scale only with `SCALED_COMPONENT_OFFSET` alone. The left edge of
 * the glyph's box stands at its side bearing, and a component inside a composite keeps
 * its own points. A glyph that cannot be read is empty and told. Treat cached contours
 * as immutable.
 *
 * @reference [OpenType](https://learn.microsoft.com/en-us/typography/opentype/otspec140/hmtx):
 *   `hmtx`, the left side bearing and the origin of a glyph
 */
export function readTrueTypeGlyphOutline(
  props: IReadTrueTypeGlyphOutlineProps,
): IAutoMovieFontSegment[][] {
  const cached: IAutoMovieFontSegment[][] | undefined = props.cache.get(
    props.glyph,
  );
  if (cached !== undefined) return cached;
  const { points, ends, origin }: IGlyphOutline = read(props, props.glyph);
  const contours: IAutoMovieFontSegment[][] = [];
  let first: number = 0;
  for (const last of ends) {
    const segments: IAutoMovieFontSegment[] = quadratics(
      points.slice(first, last + 1).map(
        ({ point, on }: IOutlinePoint): IOutlinePoint => ({
          point: [point[0] - origin, point[1]],
          on,
        }),
      ),
    );
    if (segments.length > 0) contours.push(segments);
    first = last + 1;
  }
  props.cache.set(props.glyph, contours);
  return contours;
}
