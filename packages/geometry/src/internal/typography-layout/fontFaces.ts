import type {
  IAutoMovieFont,
  IAutoMovieFontGlyph,
  IAutoMovieFontKerning,
  IAutoMovieLayoutText,
} from "@automovie/interface";

import { CODE_POINT_COUNT } from "./CODE_POINT_COUNT";
import type { IFontFace } from "./IFontFace";

/** The font of a text and then its fallbacks, in the order they are asked. */
export function fontFaces({
  font,
  fallbacks,
  size,
}: Pick<IAutoMovieLayoutText.IProps, "font" | "fallbacks" | "size">): IFontFace[] {
  const sourceCount: number = 1 + (fallbacks ? fallbacks.length : 0);
  const result: IFontFace[] = new Array<IFontFace>(sourceCount);
  for (let order: number = 0; order < sourceCount; ++order) {
    const face: IAutoMovieFont = order === 0 ? font : fallbacks![order - 1]!;
    const glyphList: readonly IAutoMovieFontGlyph[] = face.glyphs;
    const glyphs: Map<number, { glyph: IAutoMovieFontGlyph; index: number }> =
      new Map();
    for (let index: number = 0; index < glyphList.length; ++index) {
      const glyph: IAutoMovieFontGlyph = glyphList[index]!;
      glyphs.set(glyph.codePoint, { glyph, index });
    }
    const kernList: readonly IAutoMovieFontKerning[] = face.kerning;
    const kerning: Map<number, number> = new Map();
    for (let k: number = 0; k < kernList.length; ++k) {
      const pair: IAutoMovieFontKerning = kernList[k]!;
      kerning.set(pair.left * CODE_POINT_COUNT + pair.right, pair.value);
    }
    result[order] = {
      path: order === 0 ? "$input.font" : `$input.fallbacks[${order - 1}]`,
      scale: size / face.unitsPerEm,
      glyphs,
      kerning,
    };
  }
  return result;
}
