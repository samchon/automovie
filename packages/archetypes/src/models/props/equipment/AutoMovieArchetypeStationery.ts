import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
} from "@automovie/interface";

import type { IStationeryDrawKindModels } from "../../../internal/handheld-accessories/IStationeryDrawKindModels";
import type { IStationeryDrawParams } from "../../../internal/handheld-accessories/IStationeryDrawParams";
import { STATIONERY_DRAW_BANDS } from "../../../internal/handheld-accessories/STATIONERY_DRAW_BANDS";
import { STATIONERY_DRAW_KINDS } from "../../../internal/handheld-accessories/STATIONERY_DRAW_KINDS";
import { STATIONERY_DRAW_MODELS } from "../../../internal/handheld-accessories/STATIONERY_DRAW_MODELS";
import { STATIONERY_DRAW_UNITS } from "../../../internal/handheld-accessories/STATIONERY_DRAW_UNITS";
import { STATIONERY_PRODUCER_VARIANTS } from "../../../internal/handheld-accessories/STATIONERY_PRODUCER_VARIANTS";
import type { StationeryDrawAffordance } from "../../../internal/handheld-accessories/StationeryDrawAffordance";
import type { StationeryDrawDimension } from "../../../internal/handheld-accessories/StationeryDrawDimension";
import type { StationeryDrawFigures } from "../../../internal/handheld-accessories/StationeryDrawFigures";
import type { StationeryDrawKind } from "../../../internal/handheld-accessories/StationeryDrawKind";
import type { StationeryDrawModel } from "../../../internal/handheld-accessories/StationeryDrawModel";
import { createStationeryArchetype } from "../../../internal/handheld-accessories/createStationeryArchetype";
import { AutoMovieArchetypeBook } from "../household/AutoMovieArchetypeBook";
import { AutoMovieArchetypeClipboard } from "./AutoMovieArchetypeClipboard";
import { AutoMovieArchetypePaper } from "./AutoMovieArchetypePaper";
import { AutoMovieArchetypePen } from "./AutoMovieArchetypePen";

/** Replays saved stationery recipes through their named producers. */
export namespace AutoMovieArchetypeStationery {
  /**
   * Build a saved book, sheet, pen, clipboard or folded map.
   *
   * @param params The source, variant and physical measurements.
   * @param seed Selects unspecified catalogue values.
   * @returns A stationery declaration for the model compiler.
   */
  export function create(
    params: AutoMovieArchetypeStationery.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStationery.Affordance,
    AutoMovieArchetypeStationery.Dimension
  > {
    return createStationeryArchetype(params, seed);
  }

  /**
   * The kinds, each built by its own producer: `book`
   * (`AutoMovieArchetypeBook`), `paper`, a loose sheet, and `map`, a folded map
   * (both `AutoMovieArchetypePaper`), `pen` (`AutoMovieArchetypePen`) and
   * `clipboard` (`AutoMovieArchetypeClipboard`).
   */
  export type Kind = StationeryDrawKind;

  /** The stationery selectors. */
  export const KINDS: readonly Kind[] = STATIONERY_DRAW_KINDS;

  /**
   * The affordance ids across the kinds; each kind builds the subset its own
   * producer lists:
   *
   * - `grip`: where the hand holds the prop: a precision pinch at a sheet's,
   *   map's or clipboard's `+Z` edge or on a pen's barrel, or a power grip on a
   *   closed book's spine on `-X`.
   * - `face`: the working face: the upper face written or read on, a pen's
   *   writing tip along `+Z`, a book's front cover riding `cover`, or a map's
   *   moving panel riding `fold`.
   * - `clickButton`: a retractable pen's button at its `-Z` end, pressed toward
   *   `+Z`; `clickButtonPad` is its end face, which moves with it.
   * - `clip`: a clipboard's clip on its hinge, opened by a thumb on `clipLever`;
   *   `clipJaw` is the edge that lies on the paper.
   * - `hinge`: the hinge along a book's spine on `-X` that opens its front pages
   *   with the cover on them, 180 degrees.
   * - `edge`: the front pages' free edge on `+X`, pinched to open the book,
   *   riding `hinge`.
   * - `cover`: the hinge that opens the book's front cover off its pages, 180
   *   degrees, riding `hinge`.
   * - `cover-edge`: the front cover's free edge on `+X`, riding `cover`.
   * - `page`: a book leaf's hinge at the spine, turning 180 degrees.
   * - `page-edge`: the leaf's free edge on `+X`, pinched to turn it, riding
   *   `page`.
   * - `fold`: a folded map's crease on `+X`, a hinge along `-Z` that unfolds the
   *   moving panel 180 degrees.
   * - `fold-edge`: the map's moving panel's free edge, pinched to unfold it,
   *   riding `fold`.
   * - `support-grip`: the map's fixed layer's `+Z` edge, pinched by the other
   *   hand.
   */
  export type Affordance = StationeryDrawAffordance;

  /**
   * Panel width along X, length along Z and thickness along Y in metres. A pen
   * uses length and barrel diameter as `thickness`, and a click pen adds the
   * length, diameter and travel of its button. A clipboard adds the sizes of its
   * clip. Mass is in kilograms.
   */
  export type Dimension = StationeryDrawDimension;

  /** Units shared by the stationery bands and clipboard catalogue. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = STATIONERY_DRAW_UNITS;

  /**
   * Saved kind, optional scene ID, applicable finite dimensions and an optional
   * clipboard catalogue model.
   */
  export type IParams = IStationeryDrawParams;

  /** Geometry and mass of one admitted clipboard catalogue entry. */
  export type Figures = StationeryDrawFigures;

  /** Esselte clipboard catalogue numbers `56055` and `604037`. */
  export type Model = StationeryDrawModel;

  /**
   * Clipboard model rows with the shared A4 board dimensions and distinct
   * masses.
   */
  export const MODELS: Readonly<{
    [K in Kind]?: Readonly<Record<IStationeryDrawKindModels[K], Figures>>;
  }> = STATIONERY_DRAW_MODELS;

  /**
   * Free dimensions by saved kind. The clipboard obtains its dimensions from
   * its selected model.
   */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>>>
  > = STATIONERY_DRAW_BANDS;

  /**
   * Named factories keyed by saved kind. Paper and map share the paper factory
   * and use distinct formats.
   */
  export const PRODUCERS = {
    book: AutoMovieArchetypeBook.create,
    paper: AutoMovieArchetypePaper.create,
    pen: AutoMovieArchetypePen.create,
    clipboard: AutoMovieArchetypeClipboard.create,
    map: AutoMovieArchetypePaper.create,
  } as const satisfies Readonly<Record<Kind, unknown>>;

  /** Named paper formats corresponding to the two saved paper selectors. */
  export interface IProducerVariants {
    /** The format for a saved loose-paper recipe. */
    paper: AutoMovieArchetypePaper.Format;

    /** The format for a saved folding-map recipe. */
    map: AutoMovieArchetypePaper.Format;
  }

  /** Mapping from saved `paper` to `sheet` and saved `map` to `foldedMap`. */
  export const PRODUCER_VARIANTS: Readonly<IProducerVariants> =
    STATIONERY_PRODUCER_VARIANTS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;
}
