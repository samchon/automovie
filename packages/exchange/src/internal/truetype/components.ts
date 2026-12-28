import { ARGS_ARE_XY_VALUES } from "./ARGS_ARE_XY_VALUES";
import { ARG_1_AND_2_ARE_WORDS } from "./ARG_1_AND_2_ARE_WORDS";
import type { IGlyphComponent } from "./IGlyphComponent";
import type { ISpan } from "./ISpan";
import { MORE_COMPONENTS } from "./MORE_COMPONENTS";
import { SCALED_COMPONENT_OFFSET } from "./SCALED_COMPONENT_OFFSET";
import { UNSCALED_COMPONENT_OFFSET } from "./UNSCALED_COMPONENT_OFFSET";
import { USE_MY_METRICS } from "./USE_MY_METRICS";
import { WE_HAVE_AN_X_AND_Y_SCALE } from "./WE_HAVE_AN_X_AND_Y_SCALE";
import { WE_HAVE_A_SCALE } from "./WE_HAVE_A_SCALE";
import { WE_HAVE_A_TWO_BY_TWO } from "./WE_HAVE_A_TWO_BY_TWO";
import { at } from "./at";

/** Read the component records of a composite glyph without following them. */
export function components(span: ISpan, offset: number): IGlyphComponent[] {
  const list: IGlyphComponent[] = [];
  let cursor: number = offset;
  let flags: number;
  do {
    flags = at(span, cursor, 2, "u16");
    const glyph: number = at(span, cursor + 2, 2, "u16");
    cursor += 4;
    const offsets: boolean = (flags & ARGS_ARE_XY_VALUES) !== 0;
    const size: 1 | 2 = (flags & ARG_1_AND_2_ARE_WORDS) !== 0 ? 2 : 1;
    // Offsets are signed and point numbers are not.
    const type: "i8" | "u8" | "i16" | "u16" =
      size === 2 ? (offsets ? "i16" : "u16") : offsets ? "i8" : "u8";
    const first: number = at(span, cursor, size, type);
    const second: number = at(span, cursor + size, size, type);
    cursor += 2 * size;

    let a: number = 1;
    let b: number = 0;
    let c: number = 0;
    let d: number = 1;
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
    const scaled: boolean =
      (flags & SCALED_COMPONENT_OFFSET) !== 0 &&
      (flags & UNSCALED_COMPONENT_OFFSET) === 0;
    list.push({
      glyph,
      metrics: (flags & USE_MY_METRICS) !== 0,
      matrix: [a, b, c, d],
      place: !offsets
        ? { type: "points", base: first, own: second }
        : {
            type: "offset",
            x: scaled ? a * first + c * second : first,
            y: scaled ? b * first + d * second : second,
          },
    });
  } while ((flags & MORE_COMPONENTS) !== 0);
  return list;

  /** An F2Dot14 number of the matrix. */
  function fixed(index: number): number {
    return at(span, cursor + index * 2, 2, "i16") / 16384;
  }
}
