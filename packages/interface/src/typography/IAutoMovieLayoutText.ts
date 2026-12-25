import type { IAutoMovieFont } from "./IAutoMovieFont";

/**
 * Data contracts of laying a text run out from a decoded font.
 *
 * Lengths are in metres in the box frame: origin bottom-left, `+x` right, `+y`
 * up; the box spans `[0, width] × [0, height]`.
 */
export namespace IAutoMovieLayoutText {
  /**
   * A text run to set in a box.
   *
   * Each of these has its own finding: a code point that no font maps, which is
   * left out; a word wider than the box and lines higher than it, which are set
   * past it; a text that needs shaping; and a nonpositive size, box edge or line
   * height, which gives no layout.
   */
  export interface IProps {
    /** The decoded font; `engine` never reads font bytes. */
    font: IAutoMovieFont;

    /**
     * Fonts asked in this order for a code point that `font` does not map; default
     * none. Lines keep the ascent, descent and gap of `font`.
     */
    fallbacks?: readonly IAutoMovieFont[];

    /**
     * The text; `\n` breaks a line, and a line also breaks where its writing
     * allows, by Unicode Standard Annex #14: at spaces, after hyphens and between
     * ideographs and kana.
     */
    text: string;

    /**
     * Em size in metres, positive: one font unit is `size / unitsPerEm` metres.
     *
     * @exclusiveMinimum 0
     */
    size: number;

    /**
     * The box the text is set in, in metres, both edges positive. A line wider
     * than `width` wraps at the last place before the limit where it may break.
     */
    box: IPropsBox;

    /** Horizontal alignment of each line; default `"start"`, the left edge. */
    align?: "start" | "center" | "end";

    /**
     * Baseline-to-baseline distance as a multiple of ascender minus descender
     * plus line gap; default 1, positive.
     *
     * @exclusiveMinimum 0
     */
    lineHeight?: number;
  }

  /** The box object of {@link IProps}. */
  export interface IPropsBox {
    /** Box width, metres. */
    width: number;

    /** Box height, metres. */
    height: number;
  }

  /** One line of a broken text. */
  export interface ITextLine {
    /** The characters in reading order, without the spaces it was broken at. */
    readonly text: string;

    /** The direction of its paragraph. */
    readonly direction: "ltr" | "rtl";
  }

  /** One glyph placed on its line. */
  export interface IGlyph {
    /** The code point drawn. */
    codePoint: number;

    /** The font it comes from: 0 for `font`, then the fallbacks from 1. */
    font: number;

    /** Box-local x of the glyph's origin on its baseline, metres. */
    x: number;

    /** Box-local y of the glyph's baseline, metres. */
    y: number;

    /** Zero-based line index, top line first. */
    line: number;
  }

  /** One set line. */
  export interface ILine {
    /** Advance width of the line, metres, kerning included. */
    width: number;

    /** Box-local y of the line's baseline, metres. */
    baseline: number;
  }

  /** The laid-out run. */
  export interface IResult {
    /**
     * Placed glyphs in reading order, spaces included; the spaces a line was
     * broken at are omitted.
     */
    glyphs: IGlyph[];

    /**
     * Lines top first; the first baseline lies one scaled ascender below the
     * box's top.
     */
    lines: ILine[];

    /** Metres per font unit, `size / unitsPerEm`, of `font` and each fallback. */
    scales: number[];
  }
}
