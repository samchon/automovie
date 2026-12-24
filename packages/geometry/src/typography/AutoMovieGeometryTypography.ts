import type {
  AutoMovieVector2Tuple,
  IAutoMovieAssetProvenance,
  IAutoMovieBuildTextGeometry,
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

import { buildRaisedLettering as buildRaisedLetteringInternal } from "../internal/typography-layout/buildRaisedLettering";
import { breakTextLines as breakTextLinesInternal } from "../internal/typography-layout/breakTextLines";
import { buildTextGeometry as buildTextGeometryInternal } from "../internal/typography-layout/buildTextGeometry";
import { flattenQuadratic as flattenQuadraticInternal } from "../internal/typography-layout/flattenQuadratic";
import { layoutText as layoutTextInternal } from "../internal/typography-layout/layoutText";
import { needsShaping as needsShapingInternal } from "../internal/typography-layout/needsShaping";
import { regionsOfGlyph as regionsOfGlyphInternal } from "../internal/typography-layout/regionsOfGlyph";
import { validateFontSources as validateFontSourcesInternal } from "../internal/typography-layout/validateFontSources";

/** Deterministic font layout, glyph geometry and font-source admission. */
export namespace AutoMovieGeometryTypography {
  /** Asset ledger context used to admit adopted font-source references. */
  export interface IFontSourceLedger {
    /** Production id whose asset uses authorize the font files. */
    production: string;

    /** Project asset provenance and use records. */
    assets: readonly IAutoMovieAssetProvenance[];
  }

  /** Extrudes a laid-out text run into closed raised lettering. */
  export function buildRaisedLettering(
    props: IAutoMovieBuildTextGeometry.IRaisedProps,
  ): IAutoMovieMesh {
    return buildRaisedLetteringInternal(props);
  }

  /** Triangulates a laid-out text run as flat glyph geometry. */
  export function buildTextGeometry(
    props: IAutoMovieBuildTextGeometry.IProps,
  ): IAutoMovieTessellation {
    const prepared: IAutoMovieResult<
      IAutoMovieTessellation,
      IAutoMovieConstraintError | IAutoMovieGeometryError,
      IAutoMovieTessellation | null
    > = buildTextGeometryInternal(props);
    if (prepared.success) return prepared.value;
    throw new Error(prepared.errors[0]!.reason);
  }

  /** Lay out and triangulate authored text, with a finding for each part left out or past the box. */
  export function prepareTextGeometry(
    props: IAutoMovieBuildTextGeometry.IProps,
  ): IAutoMovieResult<
    IAutoMovieTessellation,
    IAutoMovieConstraintError | IAutoMovieGeometryError,
    IAutoMovieTessellation | null
  > {
    return buildTextGeometryInternal(props);
  }

  /** Flattens a quadratic arc within a positive maximum chord error. */
  export function flattenQuadratic(
    start: Readonly<AutoMovieVector2Tuple>,
    control: Readonly<AutoMovieVector2Tuple>,
    end: Readonly<AutoMovieVector2Tuple>,
    tolerance: number,
  ): AutoMovieVector2Tuple[] {
    return flattenQuadraticInternal(start, control, end, tolerance);
  }

  /**
   * Breaks a text at each forced break, and where a line would not fit at the
   * last place its writing allows, by Unicode Standard Annex #14.
   */
  export function breakTextLines(
    text: string,
    fits: (line: IAutoMovieLayoutText.ITextLine) => boolean,
  ): IAutoMovieLayoutText.ITextLine[] {
    return breakTextLinesInternal(text, fits);
  }

  /**
   * Whether a text has letters that join, run from right to left or carry marks
   * without a code point of their own. {@link layoutText} sets it wrong, and the
   * text engine of a browser or system sets it right.
   */
  export function needsShaping(text: string): boolean {
    return needsShapingInternal(text);
  }

  /** Lays out text in a decoded font and a metre-sized box. */
  export function layoutText(
    props: IAutoMovieLayoutText.IProps,
  ): IAutoMovieLayoutText.IResult {
    const prepared: IAutoMovieResult<
      IAutoMovieLayoutText.IResult,
      IAutoMovieConstraintError,
      IAutoMovieLayoutText.IResult | null
    > = layoutTextInternal(props);
    if (prepared.success) return prepared.value;
    throw new Error(prepared.errors[0]!.reason);
  }

  /** Flattens one glyph's contours and bounds the ink they wind around. */
  export function regionsOfGlyph(
    glyph: IAutoMovieFontGlyph,
    scale: number,
    tolerance: number,
  ): IAutoMoviePlanarRegion[] {
    const prepared: IAutoMovieResult<
      IAutoMoviePlanarRegion[],
      IAutoMovieConstraintError,
      null
    > =
      regionsOfGlyphInternal(glyph, scale, tolerance);
    if (prepared.success) return prepared.value;
    throw new Error(prepared.errors[0]!.reason);
  }

  /** Admits font-source records and appends any diagnostics to the collector. */
  export function validateFontSources(
    sources: readonly IAutoMovieFontSource[] | undefined,
    path: string,
    collector: IAutoMovieViolationAppendSink,
    ledger?: IFontSourceLedger,
  ): void {
    return validateFontSourcesInternal(sources, path, collector, ledger);
  }
}
