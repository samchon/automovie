import type { IAutoMovieFontSegment } from "@automovie/interface";

import { formatCount } from "../text/formatCount";
import type {
  IReadTrueTypeGlyphOutlineProps,
} from "./IReadTrueTypeGlyphOutlineProps";
import type { ISpan } from "./ISpan";
import { MAX_COMPONENT_DEPTH } from "./MAX_COMPONENT_DEPTH";
import { at } from "./at";
import { composite } from "./composite";
import { simple } from "./simple";

/**
 * Read one glyph with the component stack above it.
 */
export function read(
  props: IReadTrueTypeGlyphOutlineProps,
  glyph: number,
  stack: readonly number[],
): IAutoMovieFontSegment[][] {
  const cached: IAutoMovieFontSegment[][] | undefined = props.cache.get(glyph);
  if (cached !== undefined) return cached;
  if (stack.includes(glyph))
    throw new Error(
      `TrueType composite glyph ${stack[0]} contains itself through glyph ${glyph}`,
    );
  if (stack.length > MAX_COMPONENT_DEPTH)
    throw new Error(
      `TrueType composite glyph ${stack[0]} nests components deeper than ${MAX_COMPONENT_DEPTH} levels`,
    );
  if (glyph < 0 || glyph + 1 >= props.loca.length)
    throw new Error(
      `TrueType glyph ${glyph} is past the font's ${formatCount(props.loca.length - 1, "glyph")}`,
    );

  const start: number = props.glyf + props.loca[glyph]!;
  const end: number = props.glyf + props.loca[glyph + 1]!;
  let contours: IAutoMovieFontSegment[][];
  if (end === start) contours = [];
  else {
    const span: ISpan = { reader: props.reader, end, glyph };
    const count: number = at(span, start, 2, "i16");
    contours =
      count >= 0
        ? simple(span, start + 10, count)
        : composite(props, span, start + 10, [...stack, glyph], read);
  }
  props.cache.set(glyph, contours);
  return contours;
}
