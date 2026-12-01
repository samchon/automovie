import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypePaper } from "./AutoMovieArchetypePaper";
import { StationeryDraw } from "./internal/StationeryDraw";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { StationeryDrawData } from "./internal/StationeryDrawData";
import { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeBook } from "./AutoMovieArchetypeBook";
import { AutoMovieArchetypePen } from "./AutoMovieArchetypePen";
import { AutoMovieArchetypeClipboard } from "./AutoMovieArchetypeClipboard";

/** Replays saved stationery recipes through their named producers. */
export namespace AutoMovieArchetypeStationery {
  /**
   * Build a saved book, sheet, pen, clipboard or folded map.
   *
   * @param params Saved kind, optional scene ID and applicable finite
   *   dimensions. Only a clipboard uses a catalogue model.
   * @param seed Numeric seed for omitted values. Without it bands use midpoints
   *   and the clipboard uses model `56055`.
   * @returns The named construction with its original `stationery` default ID
   *   and local contact frames.
   * @throws {AutoMovieArchetypeRefusal} If a kind, model or fixed value is
   *   inadmissible.
   */
  export function create(
    params: AutoMovieArchetypeStationery.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeStationery.Affordance,
    AutoMovieArchetypeStationery.Dimension
  > {
    const kind: AutoMovieArchetypeStationery.Kind = params.kind;
    if (kind === "paper" || kind === "map")
      return AutoMovieArchetypePaper.create(
        {
          ...params,
          format: AutoMovieArchetypeStationery.PRODUCER_VARIANTS[kind],
        },
        seed,
      );

    // The saved input spans every variant. The selected producer checks its original recipe.
    return AutoMovieArchetypeStationery.PRODUCERS[kind](params, seed);
  }

  /**
   * The kinds, each built by its own producer: `book`
   * (`AutoMovieArchetypeBook`), `paper`, a loose sheet, and `map`, a folded map
   * (both `AutoMovieArchetypePaper`), `pen` (`AutoMovieArchetypePen`) and
   * `clipboard` (`AutoMovieArchetypeClipboard`).
   */
  export type Kind = StationeryDraw.Kind;

  /** Saved stationery selectors in gallery order. */
  export const KINDS: readonly StationeryDraw.Kind[] = [
    "book",
    "paper",
    "pen",
    "clipboard",
    "map",
  ];

  /**
   * The affordance ids across the kinds; each kind builds the subset its own
   * producer lists:
   *
   * - `grip`: where the hand holds the prop: a precision pinch at a sheet's,
   *   map's or clipboard's `+Z` edge or on a pen's barrel, or a power grip on a
   *   closed book's spine on `-X`.
   * - `face`: the working face: the upper face written or read on, a pen's
   *   writing tip along `+Z`, a book's front cover riding `hinge`, or a map's
   *   moving panel riding `fold`.
   * - `hinge`: a book cover's hinge along the spine on `-X`, opening 180 degrees.
   * - `edge`: the book cover's free edge on `+X`, pinched to open it, riding
   *   `hinge`.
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
  export type Affordance = StationeryDraw.Affordance;

  /**
   * Panel width along X, length along Z and thickness along Y in metres. A pen
   * uses length and barrel diameter as `thickness`. Mass is in kilograms.
   */
  export type Dimension = StationeryDraw.Dimension;

  /** Units shared by the stationery bands and clipboard catalogue. */
  export const UNITS: Readonly<
    Record<StationeryDraw.Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    width: "m",
    length: "m",
    thickness: "m",
    mass: "kg",
  };

  /**
   * Saved kind, optional scene ID, applicable finite dimensions and an optional
   * clipboard catalogue model.
   */
  export type IParams = StationeryDraw.IParams;

  /** Geometry and mass of one admitted clipboard catalogue entry. */
  export type Figures = StationeryDraw.Figures;

  /** Esselte clipboard catalogue numbers `56055` and `604037`. */
  export type Model = StationeryDraw.Model;

  /**
   * Clipboard model rows with the shared A4 board dimensions and distinct
   * masses.
   */
  export const MODELS: Readonly<{
    [StationeryDraw.K in StationeryDraw.Kind]?: Readonly<
      Record<
        StationeryDraw.IKindModels[StationeryDraw.K],
        StationeryDraw.Figures
      >
    >;
  }> = {
    clipboard: {
      "56055": { width: 0.232, length: 0.349, thickness: 0.003, mass: 0.168 },
      "604037": { width: 0.232, length: 0.349, thickness: 0.003, mass: 0.19 },
    },
  };

  /**
   * Free dimensions by saved kind. The clipboard obtains its dimensions from
   * its selected model.
   */
  export const BANDS: Readonly<
    Record<
      StationeryDraw.Kind,
      Readonly<
        Partial<Record<StationeryDraw.Dimension, IAutoMovieArchetypeBand>>
      >
    >
  > = {
    book: {
      width: AutoMovieArchetypeBand.metres(
        0.11,
        0.156,
        StationeryDrawData.BOOK,
        true,
      ),
      length: AutoMovieArchetypeBand.metres(
        0.178,
        0.234,
        StationeryDrawData.BOOK,
        true,
      ),
      thickness: AutoMovieArchetypeBand.metres(
        0.009,
        0.039,
        StationeryDrawData.THICKNESS,
        true,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        0.17,
        0.34,
        "mass-market paperback mass, bookseller figures seen only in search results",
        true,
      ),
    },
    paper: {
      width: AutoMovieArchetypeBand.metres(
        0.21,
        0.216,
        StationeryDrawData.PAPER,
        true,
      ),
      length: AutoMovieArchetypeBand.metres(
        0.279,
        0.297,
        StationeryDrawData.PAPER,
        true,
      ),
      thickness: AutoMovieArchetypeBand.metres(
        0.0001,
        0.0001,
        "80 g/m2 office paper is about 0.1 mm thick, not read at a source",
        true,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        0.0048,
        0.005,
        "80 g/m2 over the sheet's area, the grammage not read at a source",
        true,
      ),
    },
    pen: {
      length: AutoMovieArchetypeBand.metres(
        0.1445,
        0.149,
        StationeryDrawData.PEN,
        true,
      ),
      thickness: AutoMovieArchetypeBand.metres(
        0.006,
        0.013,
        StationeryDrawData.PEN,
        true,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        0.005,
        0.01,
        AutoMovieArchetypeBand.TYPICAL_MASS,
        true,
      ),
    },
    clipboard: {},
    map: {
      width: AutoMovieArchetypeBand.metres(0.11, 0.11, StationeryDrawData.MAP),
      length: AutoMovieArchetypeBand.metres(0.25, 0.25, StationeryDrawData.MAP),
      thickness: AutoMovieArchetypeBand.metres(
        0.007,
        0.007,
        StationeryDrawData.MAP,
        true,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        0.089,
        0.09,
        StationeryDrawData.MAP,
        true,
      ),
    },
  };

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
  } as const satisfies Readonly<
    Record<AutoMovieArchetypeStationery.Kind, unknown>
  >;

  /** Named paper formats corresponding to the two saved paper selectors. */
  export interface IProducerVariants {
    /** The format for a saved loose-paper recipe. */
    paper: AutoMovieArchetypePaper.Format;

    /** The format for a saved folding-map recipe. */
    map: AutoMovieArchetypePaper.Format;
  }

  /** Mapping from saved `paper` to `sheet` and saved `map` to `foldedMap`. */
  export const PRODUCER_VARIANTS: Readonly<AutoMovieArchetypeStationery.IProducerVariants> =
    {
      paper: "sheet",
      map: "foldedMap",
    };
}
