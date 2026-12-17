import type {
  AutoMovieVector2Tuple,
  IAutoMovieFontSegment,
} from "@automovie/interface";

import { ARGS_ARE_XY_VALUES } from "./ARGS_ARE_XY_VALUES";
import { ARG_1_AND_2_ARE_WORDS } from "./ARG_1_AND_2_ARE_WORDS";
import type {
  IReadTrueTypeGlyphOutlineProps,
} from "./IReadTrueTypeGlyphOutlineProps";
import type { ISpan } from "./ISpan";
import { MORE_COMPONENTS } from "./MORE_COMPONENTS";
import { SCALED_COMPONENT_OFFSET } from "./SCALED_COMPONENT_OFFSET";
import { UNSCALED_COMPONENT_OFFSET } from "./UNSCALED_COMPONENT_OFFSET";
import { WE_HAVE_AN_X_AND_Y_SCALE } from "./WE_HAVE_AN_X_AND_Y_SCALE";
import { WE_HAVE_A_SCALE } from "./WE_HAVE_A_SCALE";
import { WE_HAVE_A_TWO_BY_TWO } from "./WE_HAVE_A_TWO_BY_TWO";
import { at } from "./at";
import type { read } from "./read";

/**
 * Resolve a composite glyph's components into transformed contours.
 */
export function composite(
  props: IReadTrueTypeGlyphOutlineProps,
  span: ISpan,
  offset: number,
  stack: readonly number[],
  readComponent: typeof read,
): IAutoMovieFontSegment[][] {
  const contours: IAutoMovieFontSegment[][] = [];
  let cursor: number = offset;
  let flags: number;
  do {
    flags = at(span, cursor, 2, "u16");
    const component: number = at(span, cursor + 2, 2, "u16");
    cursor += 4;
    if ((flags & ARGS_ARE_XY_VALUES) === 0)
      throw new Error(
        `TrueType composite glyph ${span.glyph} places component ${component} by matching point numbers, which is not supported; use x/y offsets`,
      );
    let dx: number;
    let dy: number;
    if ((flags & ARG_1_AND_2_ARE_WORDS) !== 0) {
      dx = at(span, cursor, 2, "i16");
      dy = at(span, cursor + 2, 2, "i16");
      cursor += 4;
    } else {
      dx = at(span, cursor, 1, "i8");
      dy = at(span, cursor + 1, 1, "i8");
      cursor += 2;
    }

    let a: number = 1;
    let b: number = 0;
    let c: number = 0;
    let d: number = 1;
    function fixed(index: number): number {
      return at(span, cursor + index * 2, 2, "i16") / 16384;
    }
    if ((flags & WE_HAVE_A_SCALE) !== 0) {
      a = fixed(0);
      d = a;
      cursor += 2;
    } else if ((flags & WE_HAVE_AN_X_AND_Y_SCALE) !== 0) {
      a = fixed(0);
      d = fixed(1);
      cursor += 4;
    } else if ((flags & WE_HAVE_A_TWO_BY_TWO) !== 0) {
      a = fixed(0);
      b = fixed(1);
      c = fixed(2);
      d = fixed(3);
      cursor += 8;
    }
    if (
      (flags & SCALED_COMPONENT_OFFSET) !== 0 &&
      (flags & UNSCALED_COMPONENT_OFFSET) === 0
    )
      [dx, dy] = [a * dx + c * dy, b * dx + d * dy];

    function map(point: AutoMovieVector2Tuple): AutoMovieVector2Tuple {
      return [
        a * point[0] + c * point[1] + dx,
        b * point[0] + d * point[1] + dy,
      ];
    }
    for (const contour of readComponent(props, component, stack))
      contours.push(
        contour.map(
          (segment: IAutoMovieFontSegment): IAutoMovieFontSegment => ({
            start: map(segment.start),
            control: map(segment.control),
            end: map(segment.end),
          }),
        ),
      );
  } while ((flags & MORE_COMPONENTS) !== 0);
  return contours;
}
