import type { IAutoMovieColor } from "../color/IAutoMovieColor";
import type { IAutoMovieSurfaceGraphicLayer } from "./IAutoMovieSurfaceGraphicLayer";

/**
 * Lettering set in the box from a shot font or the renderer's system UI font,
 * and laid on the surface with it. The system font and script fallback depend
 * on the host's fonts.
 *
 * A newline breaks a line. In the system UI font a line wider than the box
 * breaks where its writing allows, by Unicode Standard Annex #14: between
 * ideographs and kana, at the words of Thai, Lao, Khmer and Burmese, and at
 * the spaces of Korean. Each paragraph runs in the direction of its first
 * letter, and coloured glyphs keep their own colours. A text that does not fit
 * its box is drawn smaller, and one in a font that the shot does not have is
 * drawn in that of the system. Each is told by a finding.
 */
export interface IAutoMovieSurfaceGraphicLayerText
  extends IAutoMovieSurfaceGraphicLayer.IBox {
  /** Discriminant. */
  kind: "text";

  /**
   * Id in the shot's `fonts` list. Without one the system UI font of the host is
   * used, with a warning, since another host may draw other letters.
   */
  font?: string;

  /**
   * Largest distance in metres between a glyph's outline and the chords drawn
   * for it. A layer with a `font` states it and is refused without it; the
   * system UI font has no outline here and ignores it.
   *
   * @exclusiveMinimum 0
   */
  tolerance?: number;

  /**
   * The text to set; nonempty.
   *
   * @minLength 1
   */
  text: string;

  /**
   * Em size as a positive fraction of the face's height; `render` multiplies
   * it by the surface's `depth` to get metres.
   *
   * @exclusiveMinimum 0
   */
  size: number;

  /** Linear colour of the letters; its alpha blends over what lies beneath. */
  color: IAutoMovieColor;

  /** Line alignment in the box; default `"start"`, the reader's left. */
  align?: "start" | "center" | "end";

  /**
   * Line pitch multiplier, default 1. The base is ascent plus descent and the
   * line gap when an explicit font supplies one.
   */
  lineHeight?: number;
}
