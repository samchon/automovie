import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { createTabletopSocialPropsArchetype } from "../../../internal/tabletop-social-props/createTabletopSocialPropsArchetype";
import { TABLETOP_SOCIAL_PROPS_BANDS } from "../../../internal/tabletop-social-props/TABLETOP_SOCIAL_PROPS_BANDS";
import { TABLETOP_SOCIAL_PROPS_REFERENCE } from "../../../internal/tabletop-social-props/TABLETOP_SOCIAL_PROPS_REFERENCE";
import { TABLETOP_SOCIAL_PROPS_UNITS } from "../../../internal/tabletop-social-props/TABLETOP_SOCIAL_PROPS_UNITS";

/**
 * Declares things played with at a table: a stacked deck of cards, a box of
 * matches and a chess clock.
 */
export namespace AutoMovieArchetypeTabletopSocialProps {
  /**
   * Declare one prop chosen by `kind`.
   *
   * Every prop lies on the floor at the origin. A card's long edge and the
   * matchbox's drawer run along `+Z`. The chess clock faces `+Z` with its two
   * dials, and its left button is on the `+X` side.
   *
   * @param params Source location, the required kind, optional scene ID and
   *   that kind's measurements, metres and kilograms.
   * @param seed Compiler seed for any optional measurement.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeTabletopSocialProps.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeTabletopSocialProps.Affordance,
    AutoMovieArchetypeTabletopSocialProps.Dimension
  > {
    return createTabletopSocialPropsArchetype(params, seed);
  }

  /** The three props. */
  export type Kind = "cardDeck" | "matchbox" | "chessClock";

  /**
   * Places and controls:
   *
   * - `leftHalf`, `rightHalf`: the lower and upper halves of the deck, each
   *   pinched across its width. `cut` slides the upper half toward `-X`.
   * - `topCard`: the back of the top card, facing `+Y`.
   * - `fanPivot`: the point near a corner that a fan of the deck turns about.
   * - `sleeve`: the matchbox's sleeve, pinched across its width.
   * - `tray`: the front of the drawer, pinched to draw it; `drawer` slides it
   *   toward `+Z`.
   * - `strikeStrip`: the striking surface on the sleeve's `+X` side.
   * - `grip`, `head`: the match lying in the tray, rides `drawer`.
   * - `leftButton`, `rightButton`: the clock's buttons, pressed along `-Y`.
   */
  export type Affordance =
    | "leftHalf"
    | "rightHalf"
    | "topCard"
    | "fanPivot"
    | "cut"
    | "sleeve"
    | "tray"
    | "drawer"
    | "strikeStrip"
    | "grip"
    | "head"
    | "leftButton"
    | "rightButton";

  /** Measurements of the deck. */
  export type CardDeckDimension =
    | "cardWidth"
    | "cardLength"
    | "deckThickness"
    | "cardThickness"
    | "cut"
    | "fanInset"
    | "mass";

  /** Measurements of the matchbox. */
  export type MatchboxDimension =
    | "width"
    | "height"
    | "length"
    | "wall"
    | "trayTravel"
    | "stickLength"
    | "stickWidth"
    | "headLength"
    | "headDiameter"
    | "mass";

  /** Measurements of the chess clock. */
  export type ChessClockDimension =
    | "width"
    | "height"
    | "depth"
    | "dialDiameter"
    | "buttonDiameter"
    | "buttonRise"
    | "buttonTravel"
    | "mass";

  /** Every measurement of the tabletop props. */
  export type Dimension =
    | CardDeckDimension
    | MatchboxDimension
    | ChessClockDimension;

  /** Source location, optional scene ID and deck measurements. */
  export interface ICardDeckParams extends Record<CardDeckDimension, number> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Which prop. */
    kind: "cardDeck";

    /** Scene object ID, defaulting to `cardDeck`. */
    id?: string;
  }

  /** Source location, optional scene ID and matchbox measurements. */
  export interface IMatchboxParams extends Record<MatchboxDimension, number> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Which prop. */
    kind: "matchbox";

    /** Scene object ID, defaulting to `matchbox`. */
    id?: string;
  }

  /** Source location, optional scene ID and clock measurements. */
  export interface IChessClockParams
    extends Record<ChessClockDimension, number> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Which prop. */
    kind: "chessClock";

    /** Scene object ID, defaulting to `chessClock`. */
    id?: string;
  }

  /** Parameters of any tabletop prop. */
  export type IParams =
    | ICardDeckParams
    | IMatchboxParams
    | IChessClockParams;

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    TABLETOP_SOCIAL_PROPS_UNITS;

  /** No kind has a sourced range; every measurement is authored. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = TABLETOP_SOCIAL_PROPS_BANDS;

  /**
   * One authored layout for each prop. No product was measured for any.
   * Pass it, or your own values, to {@link create}.
   */
  export const REFERENCE: Readonly<{
    cardDeck: Readonly<Record<CardDeckDimension, number>>;
    matchbox: Readonly<Record<MatchboxDimension, number>>;
    chessClock: Readonly<Record<ChessClockDimension, number>>;
  }> = TABLETOP_SOCIAL_PROPS_REFERENCE;
}
