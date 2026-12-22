import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { TABLETOP_SOCIAL_PROPS_BANDS } from "../../../internal/tabletop-social-props/TABLETOP_SOCIAL_PROPS_BANDS";
import { TABLETOP_SOCIAL_PROPS_REFERENCE } from "../../../internal/tabletop-social-props/TABLETOP_SOCIAL_PROPS_REFERENCE";
import { TABLETOP_SOCIAL_PROPS_UNITS } from "../../../internal/tabletop-social-props/TABLETOP_SOCIAL_PROPS_UNITS";
import { createTabletopSocialPropsArchetype } from "../../../internal/tabletop-social-props/createTabletopSocialPropsArchetype";

/**
 * Declares things played with at a table: a deck of cards, one player's hand of
 * them, a box of matches, a match out of it and a chess clock.
 */
export namespace AutoMovieArchetypeTabletopSocialProps {
  /**
   * Declare one prop chosen by `kind`.
   *
   * Every prop lies on the floor at the origin. A card's long edge, the
   * matchbox's tray and a match run along `+Z`. The deck is declared card by
   * card, so it cuts and fans, and so is the hand, whose cards stay in it: a card
   * that is played or drawn is a model of its own. The matches in a box stay in
   * its tray; a match that a hand takes out is a `matchStick` of its own. The
   * chess clock is an electronic one: it faces `+Z` with a display for each player, its left
   * button is on the `+X` side, and each button springs back by itself, so the
   * two are not joined by a rocker.
   *
   * @param params Source location, the required kind, optional scene ID and
   *   that kind's measurements, metres, kilograms and degrees.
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

  /** The props. */
  export type Kind =
    | "cardDeck"
    | "cardHand"
    | "matchbox"
    | "matchStick"
    | "chessClock";

  /**
   * Places and controls:
   *
   * - `leftHalf`, `rightHalf`: the lower and upper halves of the deck, each
   *   pinched across its width.
   * - `topCard`: the back of the top card, facing `+Y`.
   * - `cut`: slides the upper half of the deck toward `-X`.
   * - `fanPivot`: turns the top card about `+Y` near the deck's corner at `+X`
   *   and `-Z`; every card below follows by its share, the lowest not at all.
   * - `card0` and on: the cards' own turns, counted from the lowest.
   * - `fan`: turns the top card of a hand by half of `fanAngle` about `+Y`; the
   *   others follow by their share, the lowest as far the other way.
   * - `pinch`: the hand of cards held between thumb and fingers at the fan's
   *   pivot, near the short edge at `-Z`.
   * - `slot`: the far edge of a hand's top card, pinched to draw a card there or to
   *   put one in. It rides `fan`.
   * - `sleeve`: the matchbox's sleeve, pinched across its width.
   * - `tray`: slides the matchbox's tray out toward `+Z`.
   * - `trayPush`: the tray's end at `-Z`, which a finger pushes to open it.
   * - `trayInside`: the room above the matches in the tray.
   * - `strikeStrip`: the striking surface on the sleeve's `+X` side.
   * - `grip`: a match's stick, pinched near its bare end.
   * - `head`: the tip of a match's head, facing along the match.
   * - `leftButton`, `rightButton`: the clock's buttons, pressed along `-Y` from
   *   their tops.
   */
  export type Affordance =
    | "fan"
    | "pinch"
    | "slot"
    | "leftHalf"
    | "rightHalf"
    | "topCard"
    | "cut"
    | "fanPivot"
    | `card${number}`
    | "sleeve"
    | "tray"
    | "trayPush"
    | "trayInside"
    | "strikeStrip"
    | "grip"
    | "head"
    | "leftButton"
    | "rightButton";

  /** Measurements of the deck. */
  export type CardDeckDimension =
    | "cardWidth"
    | "cardLength"
    | "cardThickness"
    | "cut"
    | "fanInset"
    | "fanAngle"
    | "mass";

  /** Measurements of a player's hand of cards. */
  export type CardHandDimension = Exclude<CardDeckDimension, "cut">;

  /** Measurements of one match. */
  export type MatchStickDimension =
    | "stickLength"
    | "stickWidth"
    | "headLength"
    | "headDiameter"
    | "mass";

  /** Measurements of the matchbox and the matches in it. */
  export type MatchboxDimension =
    | MatchStickDimension
    | "width"
    | "height"
    | "length"
    | "wall"
    | "trayTravel";

  /** Measurements of the chess clock. */
  export type ChessClockDimension =
    | "width"
    | "height"
    | "depth"
    | "displayWidth"
    | "displayHeight"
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

    /** How many cards lie in the deck, two or more. */
    cards: number;

    /** Scene object ID, defaulting to `cardDeck`. */
    id?: string;
  }

  /** Source location, optional scene ID and the hand's measurements. */
  export interface ICardHandParams extends Record<CardHandDimension, number> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Which prop. */
    kind: "cardHand";

    /** How many cards the player holds, two or more. */
    cards: number;

    /** Scene object ID, defaulting to `cardHand`. */
    id?: string;
  }

  /** Source location, optional scene ID and matchbox measurements. */
  export interface IMatchboxParams extends Record<MatchboxDimension, number> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Which prop. */
    kind: "matchbox";

    /** How many matches lie side by side in the tray. */
    matches: number;

    /** Scene object ID, defaulting to `matchbox`. */
    id?: string;
  }

  /** Source location, optional scene ID and match measurements. */
  export interface IMatchStickParams
    extends Record<MatchStickDimension, number> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Which prop. */
    kind: "matchStick";

    /** Scene object ID, defaulting to `matchStick`. */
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
    | ICardHandParams
    | IMatchboxParams
    | IMatchStickParams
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
    cardDeck: Readonly<Record<CardDeckDimension, number>> &
      Readonly<{ cards: number }>;
    cardHand: Readonly<Record<CardHandDimension, number>> &
      Readonly<{ cards: number }>;
    matchbox: Readonly<Record<MatchboxDimension, number>> &
      Readonly<{ matches: number }>;
    matchStick: Readonly<Record<MatchStickDimension, number>>;
    chessClock: Readonly<Record<ChessClockDimension, number>>;
  }> = TABLETOP_SOCIAL_PROPS_REFERENCE;
}
