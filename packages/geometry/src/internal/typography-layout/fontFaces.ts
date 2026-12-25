import type {
  IAutoMovieFont,
  IAutoMovieFontGlyph,
  IAutoMovieFontKerning,
  IAutoMovieLayoutText,
} from "@automovie/interface";

import type { IFontFace } from "./IFontFace";

/** The font of a text and then its fallbacks, in the order they are asked. */
export function fontFaces({
  font,
  fallbacks,
  size,
}: Pick<IAutoMovieLayoutText.IProps, "font" | "fallbacks" | "size">): IFontFace[] {
  return [font, ...(fallbacks ?? [])].map(
    (face: IAutoMovieFont, order: number): IFontFace => ({
      path: order === 0 ? "$input.font" : `$input.fallbacks[${order - 1}]`,
      scale: size / face.unitsPerEm,
      glyphs: new Map(
        face.glyphs.map(
          (
            glyph: IAutoMovieFontGlyph,
            index: number,
          ): [number, { glyph: IAutoMovieFontGlyph; index: number }] => [
            glyph.codePoint,
            { glyph, index },
          ],
        ),
      ),
      kerning: new Map(
        face.kerning.map(
          ({ left, right, value }: IAutoMovieFontKerning): [string, number] => [
            `${left},${right}`,
            value,
          ],
        ),
      ),
    }),
  );
}
