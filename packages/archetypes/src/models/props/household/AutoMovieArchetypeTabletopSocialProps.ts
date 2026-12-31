import type {
  AutoMovieModelUnit,
  IAutoMovieArchetypeError,
  IAutoMovieCompilerCollection,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartModel,
  IAutoMovieResult,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { scaled } from "../../../internal/authored-measures/scaled";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareCardDeckPart } from "../../../internal/household-parts/declareCardDeckPart";
import { declareCardHandPart } from "../../../internal/household-parts/declareCardHandPart";
import { declareChessClockPart } from "../../../internal/household-parts/declareChessClockPart";
import { declareDeckOfCards } from "../../../internal/household-parts/declareDeckOfCards";
import { declareMatchStickPart } from "../../../internal/household-parts/declareMatchStickPart";
import { declareMatchboxPart } from "../../../internal/household-parts/declareMatchboxPart";
import { declareSingleCardPart } from "../../../internal/household-parts/declareSingleCardPart";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import { CLOCK_SIGN } from "../../../internal/tabletop-social-props/CLOCK_SIGN";
import { MATCH_HEAD } from "../../../internal/tabletop-social-props/MATCH_HEAD";
import { TABLETOP_SOCIAL_PROPS_COLORS } from "../../../internal/tabletop-social-props/TABLETOP_SOCIAL_PROPS_COLORS";
import { TABLETOP_SOCIAL_PROPS_REFERENCE } from "../../../internal/tabletop-social-props/TABLETOP_SOCIAL_PROPS_REFERENCE";
import { TABLETOP_SOCIAL_PROPS_UNITS } from "../../../internal/tabletop-social-props/TABLETOP_SOCIAL_PROPS_UNITS";
import { createSingleCards } from "../../../internal/tabletop-social-props/createSingleCards";
import { createTabletopSocialPropsArchetype } from "../../../internal/tabletop-social-props/createTabletopSocialPropsArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/**
 * Declares things played with at a table: a deck of cards in one piece or card by
 * card, one player's hand of them, a box of matches, a match out of it and a
 * chess clock.
 */
export namespace AutoMovieArchetypeTabletopSocialProps {
  /**
   * Declare one prop chosen by `kind`.
   *
   * Every prop lies on the floor at the origin. A card's long edge, the
   * matchbox's tray and a match run along `+Z`. The cards of the deck and of the
   * hand are parts of one model, so it cuts and fans and none of them leaves it: a
   * card that is played or drawn is a `singleCard`, and {@link createDeckOfCards}
   * declares a whole deck of those. The matches in a box stay in
   * its tray; a match that a hand takes out is a `matchStick` of its own. The
   * chess clock is an electronic one: it faces `+Z` with a display for each player, its left
   * button is on the `+X` side, and each button springs back by itself, so the
   * two are not joined by a rocker.
   *
   * @param params Source location, the required kind, optional scene ID and
   *   that kind's measurements, metres, kilograms and degrees.
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeTabletopSocialProps.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeTabletopSocialProps.Affordance,
    AutoMovieArchetypeTabletopSocialProps.Dimension
  > {
    const { detail, ...physical } = params;
    const model = createTabletopSocialPropsArchetype(physical, seed);
    // The tray opening stays square. A quarter of the card thickness in half-length units.
    return dressModel(model, detail, FITTING_DETAILS.tabletopSocialProps, () =>
      params.kind === "matchbox"
        ? [
            {
              part: "sleeve",
              form: {
                type: "finish",
                unit: "z",
                bodies: [
                  {
                    form: {
                      type: "edge",
                      stations: [
                        [0, 0],
                        [0.96, 0],
                        [
                          1,
                          scaled<Dimension>(0.5, {
                            operator: "/",
                            left: { dimension: "wall" },
                            right: { dimension: "length" },
                          }),
                        ],
                      ],
                    },
                  },
                ],
              },
            },
          ]
        : [],
    );
  }

  /**
   * Declare a deck whose every card is a model of its own.
   *
   * A hand can hold half of it, let the cards run one by one, fan them and take
   * any one away, since nothing joins a card to the next. The ids are `id` and
   * the card's number, from `0` for the lowest. They all lie at the origin until
   * a scene stacks them: each card's `rest` on the `top` of the one below it. For
   * a fan, a card's `pivot` goes on the `pivotTop` of the one below, turned about
   * it.
   *
   * @param collection The public compiler operation that admits and enumerates independent models.
   * @param params Source location, how many cards, the ids' beginning and one
   *   card's measurements, metres and kilograms.
   * @param seed Decides nothing here, since no size is drawn.
   * @returns Model declarations in order, lowest first, and any count error.
   */
  export function createDeckOfCards(
    collection: IAutoMovieCompilerCollection,
    params: AutoMovieArchetypeTabletopSocialProps.ISingleCardsParams,
    seed?: number,
  ): Deck<IAutoMovieModelDeclaration<Affordance, Dimension>> {
    return createSingleCards(collection, params, create, seed);
  }

  /** A loose collection can be empty. An invalid count returns no cards and names the input. */
  export type Deck<T> = IAutoMovieResult<readonly T[], IAutoMovieArchetypeError>;

  /** The props. */
  export type Kind =
    | "cardDeck"
    | "cardHand"
    | "singleCard"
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
   * - `mouth`: the far edge of a hand's top card, pinched to draw a card there or to
   *   put one in; there it rides `fan`. A single card has it too.
   * - `rest`, `top`: the middle of a single card's face and of its back, where the
   *   card below and the card above it lie.
   * - `pivot`, `pivotTop`: the places under and over a single card near its corner
   *   at `+X` and `-Z`, about which cards fan.
   * - `sides`, `ends`: a single card pinched by its long edges and by its short
   *   ones, as a hand holds a packet of them.
   * - `sleeve`: the matchbox's sleeve, pinched across its width.
   * - `tray`: slides the matchbox's tray out toward `+Z`.
   * - `trayPush`: the tray's end at `-Z`, which a finger pushes to open it.
   * - `trayInside`: the room above the matches in the tray.
   * - `strikeStrip`: the striking surface on the sleeve's `+X` side.
   * - `grip`: a match's bare stick, pinched anywhere along it.
   * - `head`: the tip of a match's head, facing along the match.
   * - `leftButton`, `rightButton`: the clock's buttons, pressed along `-Y` from
   *   their tops.
   */
  export type Affordance =
    | "fan"
    | "pinch"
    | "mouth"
    | "rest"
    | "top"
    | "pivot"
    | "pivotTop"
    | "sides"
    | "ends"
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
    | "corner"
    | "margin"
    | "cut"
    | "fanInset"
    | "fanAngle"
    | "mass";

  /** Measurements of one card that is a model of its own. */
  export type SingleCardDimension = Exclude<
    CardDeckDimension,
    "cut" | "fanAngle"
  >;

  /**
   * Finer measurements, each {@link REFERENCE}'s where the author states none:
   *
   * - `corner`, `margin`: how much is cut off a card's corners, and the white
   *   border of its printed back.
   * - `play`: how far the tray keeps from the sleeve beside and above it.
   * - `strikeLength`, `strikeThickness`: a striking strip along the box and how
   *   thick it lies on it.
   * - `caseCorner`, `displayRise`: how much is cut off the clock's long edges, and
   *   how far a display stands out of its front.
   */
  export type Shape =
    | "corner"
    | "margin"
    | "play"
    | "strikeLength"
    | "strikeThickness"
    | "caseCorner"
    | "displayRise";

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
    | "play"
    | "strikeLength"
    | "strikeThickness"
    | "trayTravel";

  /** Measurements of the chess clock. */
  export type ChessClockDimension =
    | "width"
    | "height"
    | "depth"
    | "caseCorner"
    | "displayRise"
    | "displayWidth"
    | "displayHeight"
    | "buttonDiameter"
    | "buttonRise"
    | "buttonTravel"
    | "mass";

  /** Every measurement of the tabletop props. */
  export type Dimension =
    | "cards"
    | "matches"
    | CardDeckDimension
    | MatchboxDimension
    | ChessClockDimension;

  /** One prop's measurements, the finer ones optional. */
  export type Measures<D extends Dimension> = Record<
    Exclude<D, Shape>,
    number
  > &
    Partial<Record<Extract<D, Shape>, number>>;

  /** What of the props has a colour of its own. */
  export type Colored = keyof typeof TABLETOP_SOCIAL_PROPS_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = TABLETOP_SOCIAL_PROPS_COLORS;

  /** What of a prop has a colour of its own. */
  export interface IColored {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** The form of a match's head. */
  export interface IMatched {
    /** Its profile from the stick to its tip; {@link HEAD} when absent. */
    head?: readonly IHeadStation[];
  }

  /** One ring of a match's head. */
  export interface IHeadStation {
    /** How far from the stick it lies, of the head's length. */
    along: number;

    /** Its width, of the head's diameter. */
    out: number;
  }

  /** The form of a match's head whose author states none; the sizes are estimates. */
  export const HEAD: readonly IHeadStation[] = MATCH_HEAD;

  /** Source location, optional scene ID and deck measurements. */
  export interface ICardDeckParams
    extends Measures<CardDeckDimension>, IColored {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which prop. */
    kind: "cardDeck";

    /** How many cards lie in the deck, two or more. */
    cards: number;

    /** Scene object ID, defaulting to `cardDeck`. */
    id?: string;
  }

  /** Source location, optional scene ID and the hand's measurements. */
  export interface ICardHandParams
    extends Measures<CardHandDimension>, IColored {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which prop. */
    kind: "cardHand";

    /** How many cards the player holds, two or more. */
    cards: number;

    /** Scene object ID, defaulting to `cardHand`. */
    id?: string;
  }

  /** Source location, optional scene ID and one card's measurements. */
  export interface ISingleCardParams
    extends Measures<SingleCardDimension>, IColored {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which prop. */
    kind: "singleCard";

    /** Scene object ID, defaulting to `singleCard`. */
    id?: string;
  }

  /** Source location, the number of cards and one card's measurements. */
  export interface ISingleCardsParams
    extends Measures<SingleCardDimension>, AutoMovieArchetypeDetail.IOptions, IColored {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /**
     * Number of separate cards, including zero for an empty collection.
     *
     * @type uint32
     */
    cards: number;

    /** What each card's scene ID begins with, defaulting to `card`. */
    id?: string;
  }

  /** Source location, optional scene ID and matchbox measurements. */
  export interface IMatchboxParams
    extends Measures<MatchboxDimension>, IColored, IMatched {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which prop. */
    kind: "matchbox";

    /** How many matches lie side by side in the tray. */
    matches: number;

    /** Scene object ID, defaulting to `matchbox`. */
    id?: string;
  }

  /** Source location, optional scene ID and match measurements. */
  export interface IMatchStickParams
    extends Record<MatchStickDimension, number>, IColored, IMatched {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which prop. */
    kind: "matchStick";

    /** Scene object ID, defaulting to `matchStick`. */
    id?: string;
  }

  /** A time as a digital clock shows it, such as `5:00`, `0:09.4` or `1:30:00`. */
  export type Reading =
    | `${number}:${number}`
    | `${number}:${number}:${number}`;

  /** Source location, optional scene ID and clock measurements. */
  export interface IChessClockParams
    extends Measures<ChessClockDimension>, IColored {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which prop. */
    kind: "chessClock";

    /** Scene object ID, defaulting to `chessClock`. */
    id?: string;

    /** The time on the display under each button; `5:00` where it is absent. */
    reading?: Readonly<Partial<Record<"left" | "right", Reading>>>;

    /** What differs of the display's signs from {@link SIGN}. */
    sign?: Partial<ISign>;
  }

  /** The seven-segment signs of a display, as shares of its height. */
  export interface ISign {
    /** A figure's width. */
    width: number;

    /** Its height. */
    height: number;

    /** The breadth of a bar and of a dot. */
    bar: number;

    /** The space to the next sign. */
    gap: number;

    /** The distance between the two dots of a colon. */
    dots: number;
  }

  /** The authored signs of a chess clock whose author states none. */
  export const SIGN: Readonly<ISign> = CLOCK_SIGN;

  /** Parameters of any tabletop prop. */
  export type IParams = AutoMovieArchetypeDetail.IOptions & (
    | ICardDeckParams
    | ICardHandParams
    | ISingleCardParams
    | IMatchboxParams
    | IMatchStickParams
    | IChessClockParams);

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    TABLETOP_SOCIAL_PROPS_UNITS;

  /**
   * One layout for each prop. Its sizes are estimates that an author can state
   * over. Pass it, or your own values, to {@link create}.
   */
  export const REFERENCE: Readonly<{
    cardDeck: Readonly<Record<CardDeckDimension, number>> &
      Readonly<{ cards: number }>;
    cardHand: Readonly<Record<CardHandDimension, number>> &
      Readonly<{ cards: number }>;
    singleCard: Readonly<Record<SingleCardDimension, number>>;
    matchbox: Readonly<Record<MatchboxDimension, number>> &
      Readonly<{ matches: number }>;
    matchStick: Readonly<Record<MatchStickDimension, number>>;
    chessClock: Readonly<Record<ChessClockDimension, number>>;
  }> = TABLETOP_SOCIAL_PROPS_REFERENCE;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      cardDeck: true,
      cardHand: true,
      singleCard: true,
      matchbox: true,
      matchStick: true,
      chessClock: true,
    }),
  } as const;

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What any prop states beside its sizes. */
  export interface ISharedPartParams {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Mass, kilograms. Absent, the prop of {@link REFERENCE} has its own and any other one weighs by its materials. */
    readonly kg?: number;
  }

  /** How many cards lie in one stack. */
  export interface IStackedCards {
    /**
     * How many cards there are, those of {@link REFERENCE} when absent.
     *
     * @type uint32
     * @minimum 2
     */
    readonly cards?: number;
  }

  /** What differs from the deck of {@link REFERENCE}. */
  export interface ICardDeckPartParams
    extends
      ISharedPartParams,
      IStackedCards,
      Readonly<Partial<Record<Exclude<CardDeckDimension, "mass">, PartMeasure>>> {
    /** Selects the deck, also when absent. */
    readonly kind?: "cardDeck";
  }

  /** What differs from the player's hand of cards of {@link REFERENCE}. */
  export interface ICardHandPartParams
    extends
      ISharedPartParams,
      IStackedCards,
      Readonly<Partial<Record<Exclude<CardHandDimension, "mass">, PartMeasure>>> {
    /** Selects the hand of cards. */
    readonly kind: "cardHand";
  }

  /** What differs from the single card of {@link REFERENCE}. */
  export interface ISingleCardPartParams
    extends
      ISharedPartParams,
      Readonly<Partial<Record<Exclude<SingleCardDimension, "mass">, PartMeasure>>> {
    /** Selects the single card. */
    readonly kind: "singleCard";
  }

  /** What differs from the matchbox of {@link REFERENCE}. */
  export interface IMatchboxPartParams
    extends
      ISharedPartParams,
      Readonly<IMatched>,
      Readonly<Partial<Record<Exclude<MatchboxDimension, "mass">, PartMeasure>>> {
    /** Selects the matchbox. */
    readonly kind: "matchbox";

    /**
     * How many matches lie side by side in the tray, those of {@link REFERENCE} when absent.
     *
     * @type uint32
     */
    readonly matches?: number;
  }

  /** What differs from the match of {@link REFERENCE}. */
  export interface IMatchStickPartParams
    extends
      ISharedPartParams,
      Readonly<IMatched>,
      Readonly<Partial<Record<Exclude<MatchStickDimension, "mass">, PartMeasure>>> {
    /** Selects the match. */
    readonly kind: "matchStick";
  }

  /** What differs from the chess clock of {@link REFERENCE}. */
  export interface IChessClockPartParams
    extends
      ISharedPartParams,
      Readonly<Partial<Record<Exclude<ChessClockDimension, "mass">, PartMeasure>>> {
    /** Selects the chess clock. */
    readonly kind: "chessClock";

    /** The time on the display under each button; `5:00` where it is absent. */
    readonly reading?: Readonly<Partial<Record<"left" | "right", Reading>>>;

    /** What differs of the display's signs from {@link SIGN}. */
    readonly sign?: Readonly<Partial<ISign>>;
  }

  /** What any prop is made of as a part. */
  export type IPartParams =
    | ICardDeckPartParams
    | ICardHandPartParams
    | ISingleCardPartParams
    | IMatchboxPartParams
    | IMatchStickPartParams
    | IChessClockPartParams;

  /**
   * Declare a prop that lies or stands on the origin, long edges, tray and match along `+Z`.
   *
   * - `cardDeck`: `leftHalf` and `rightHalf`, the lower and the upper half, and `topCard`. `cut`
   *   slides the upper half toward `-X`. `fanPivot` turns the top card about the corner at `+X`
   *   and `-Z`, and `card` with its number follows for every card between it and the lowest.
   * - `cardHand`: `pinch` near the edge at `-Z` and `mouth` at the far edge of the top card.
   *   `fan` opens it evenly to both sides, and the other cards follow by `card` and number.
   * - `singleCard`: `rest`, `top`, `pivot`, `pivotTop`, `sides`, `ends` and `mouth`.
   * - `matchbox`: `sleeve`, `strikeStrip` on its left side, and `trayPush` and `trayInside` on
   *   the `tray`, which slides out.
   * - `matchStick`: `grip` and `head`.
   * - `chessClock`: facing `+Z`, with `leftButton` and `rightButton` as places and as controls.
   *
   * @param params The kind and what differs from {@link REFERENCE}.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    switch (params.kind) {
      case undefined:
      case "cardDeck":
        return declareCardDeckPart(params, REFERENCE.cardDeck);
      case "cardHand":
        return declareCardHandPart(params, REFERENCE.cardHand);
      case "singleCard":
        return declareSingleCardPart(params, REFERENCE.singleCard);
      case "matchbox":
        return declareMatchboxPart(params, REFERENCE.matchbox, HEAD);
      case "matchStick":
        return declareMatchStickPart(params, REFERENCE.matchStick, HEAD);
      case "chessClock":
        return declareChessClockPart(params, REFERENCE.chessClock, SIGN);
    }
  }

  /** What differs from the single card of {@link REFERENCE} for each card of a deck. */
  export interface IDeckOfCardsPartParams extends Omit<ISingleCardPartParams, "kind"> {
    /**
     * How many cards lie in the deck.
     *
     * @type uint32
     */
    readonly cards: number;

    /** What each card's id begins with, defaulting to `card`. */
    readonly id?: string;
  }

  /**
   * Declare a deck whose every card is a part model of its own, for a hand that takes, runs or
   * fans them one by one. The ids are `id` and the card's number from 0, and the lowest card
   * comes first. A scene stacks them: each `rest` on the `top` below it, or each `pivot` on the
   * `pivotTop` below it for a fan.
   *
   * @param collection The public compiler operation that admits and enumerates independent parts.
   * @param params How many cards, the ids' beginning and what differs from {@link REFERENCE}.
   */
  export function deckOfCards(
    collection: IAutoMovieCompilerCollection,
    params: IDeckOfCardsPartParams,
  ): Deck<IAutoMoviePartModel> {
    return declareDeckOfCards(collection, params, part);
  }
}
