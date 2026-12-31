import type {
  AutoMovieVector2Tuple,
  IAutoMovieAssetProvenance,
  IAutoMovieAssetUse,
  IAutoMovieBuildTextGeometry,
  IAutoMovieCompilerQueryContext,
  IAutoMovieConstraintError,
  IAutoMovieFontGlyph,
  IAutoMovieFontSource,
  IAutoMovieGeometryError,
  IAutoMovieLayoutText,
  IAutoMovieMesh,
  IAutoMoviePlanarRegion,
  IAutoMovieResult,
  IAutoMovieTessellation,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import * as breakTextLinesModule from "../internal/typography-layout/breakTextLines";
import * as buildRaisedLetteringModule from "../internal/typography-layout/buildRaisedLettering";
import { buildTextGeometry } from "../internal/typography-layout/buildTextGeometry";
import * as flattenQuadraticModule from "../internal/typography-layout/flattenQuadratic";
import * as layoutTextModule from "../internal/typography-layout/layoutText";
import * as needsShapingModule from "../internal/typography-layout/needsShaping";
import { prepareTextLines } from "../internal/typography-layout/prepareTextLines";
import * as regionsOfGlyphModule from "../internal/typography-layout/regionsOfGlyph";
import * as validateFontSourcesModule from "../internal/typography-layout/validateFontSources";

/** Deterministic font layout, glyph geometry and font-source admission. */
export namespace AutoMovieGeometryTypography {
  /** Asset ledger context used to admit adopted font-source references. */
  export interface IFontSourceLedger {
    /** Production id whose asset uses authorize the font files. */
    readonly production: string;

    /** Project asset provenance and use records. */
    readonly assets: readonly IFontSourceRecord[];
  }

  /** What font admission takes of one asset record, which it never changes. */
  export interface IFontSourceRecord
    extends IAutoMovieCompilerQueryContext.IData<
      Pick<
        IAutoMovieAssetProvenance,
        "path" | "digest" | "license" | "processing" | "eligibility"
      >
    > {
    /** Uses of the asset, each in one production. */
    readonly uses: readonly IAutoMovieCompilerQueryContext.IData<IAutoMovieAssetUse>[];
  }

  /** The places at which one text may break, which gives its lines for each test of a width. */
  export type ITextBreaks = (
    fits: (line: IAutoMovieLayoutText.ITextLine) => boolean,
  ) => IAutoMovieLayoutText.ITextLine[];

  /**
   * Lays out authored text and extrudes it into closed raised lettering, with a
   * finding for each part left out or past the box.
   */
  export function buildRaisedLettering(
    props: IAutoMovieBuildTextGeometry.IRaisedProps,
  ): IAutoMovieResult<
    IAutoMovieMesh,
    IAutoMovieConstraintError | IAutoMovieGeometryError,
    IAutoMovieMesh | null
  > {
    return buildRaisedLetteringModule.buildRaisedLettering(props);
  }

  /** Lay out and triangulate authored text, with a finding for each part left out or past the box. */
  export function prepareTextGeometry(
    props: IAutoMovieBuildTextGeometry.IProps,
  ): IAutoMovieResult<
    IAutoMovieTessellation,
    IAutoMovieConstraintError | IAutoMovieGeometryError,
    IAutoMovieTessellation | null
  > {
    return buildTextGeometry(props);
  }

  /** Flattens a quadratic arc within a positive maximum chord error. */
  export function flattenQuadratic(
    start: Readonly<AutoMovieVector2Tuple>,
    control: Readonly<AutoMovieVector2Tuple>,
    end: Readonly<AutoMovieVector2Tuple>,
    tolerance: number,
  ): AutoMovieVector2Tuple[] {
    return flattenQuadraticModule.flattenQuadratic(start, control, end, tolerance);
  }

  /**
   * Breaks a text at each forced break, and where a line would not fit at the
   * last place its writing allows, by Unicode Standard Annex #14.
   */
  export function breakTextLines(
    text: string,
    fits: (line: IAutoMovieLayoutText.ITextLine) => boolean,
  ): IAutoMovieLayoutText.ITextLine[];

  /** Finds the places at which a text may break once, to break it to several widths. */
  export function breakTextLines(text: string): ITextBreaks;

  export function breakTextLines(
    text: string,
    fits?: (line: IAutoMovieLayoutText.ITextLine) => boolean,
  ): IAutoMovieLayoutText.ITextLine[] | ITextBreaks {
    return fits === undefined
      ? prepareTextLines(text)
      : breakTextLinesModule.breakTextLines(text, fits);
  }

  /**
   * Whether a text has letters that join, run from right to left or carry marks
   * without a code point of their own. {@link layoutText} sets it wrong, and the
   * text engine of a browser or system sets it right.
   */
  export function needsShaping(text: string): boolean {
    return needsShapingModule.needsShaping(text);
  }

  /**
   * Lays out text in a decoded font and a metre-sized box. What does not fit is
   * set past the box and what no font maps is left out, each with a finding.
   */
  export function layoutText(
    props: IAutoMovieLayoutText.IProps,
  ): IAutoMovieResult<
    IAutoMovieLayoutText.IResult,
    IAutoMovieConstraintError,
    IAutoMovieLayoutText.IResult | null
  > {
    return layoutTextModule.layoutText(props);
  }

  /** Flattens one glyph's contours and bounds the ink they wind around. */
  export function regionsOfGlyph(
    glyph: IAutoMovieFontGlyph,
    scale: number,
    tolerance: number,
  ): IAutoMovieResult<
    IAutoMoviePlanarRegion[],
    IAutoMovieConstraintError,
    null
  > {
    return regionsOfGlyphModule.regionsOfGlyph(glyph, scale, tolerance);
  }

  /** Admits font-source records and appends any diagnostics to the collector. */
  export function validateFontSources(
    sources: readonly IAutoMovieFontSource[] | undefined,
    path: string,
    collector: IAutoMovieViolationAppendSink,
    ledger?: IFontSourceLedger,
  ): void {
    return validateFontSourcesModule.validateFontSources(sources, path, collector, ledger);
  }
}
