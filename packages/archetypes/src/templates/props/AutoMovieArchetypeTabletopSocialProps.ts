import { TABLETOP_SOCIAL_PROPS_REFERENCE } from "../../internal/templates/tabletopsocialprops/TABLETOP_SOCIAL_PROPS_REFERENCE";
import { TABLETOP_SOCIAL_PROPS_COLORS } from "../../internal/templates/tabletopsocialprops/TABLETOP_SOCIAL_PROPS_COLORS";
import { TABLETOP_SOCIAL_PROPS_HEAD } from "../../internal/templates/tabletopsocialprops/TABLETOP_SOCIAL_PROPS_HEAD";
import { TABLETOP_SOCIAL_PROPS_SIGN } from "../../internal/templates/tabletopsocialprops/TABLETOP_SOCIAL_PROPS_SIGN";
import type {
  IAutoMovieArchetypeError,
  IAutoMovieCompilerCollection,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartModel,
  IAutoMovieResult,
} from "@automovie/interface";

import { declareDeckOfCardsPart } from "../../internal/templates/card-deck/declareDeckOfCardsPart";
import { declareTabletopSocialPropsPart } from "../../internal/templates/tabletopsocialprops/declareTabletopSocialPropsPart";

/** Declares tabletop social props: card deck, card hand, single card, matchbox, match stick and chess clock. */
export namespace AutoMovieArchetypeTabletopSocialProps {
  export type Kind = "cardDeck" | "cardHand" | "singleCard" | "matchbox" | "matchStick" | "chessClock";
  export type Affordance = "fan" | "pinch" | "mouth" | "rest" | "top" | "pivot" | "pivotTop" | "sides" | "ends" | "leftHalf" | "rightHalf" | "topCard" | "cut" | "fanPivot" | `card${number}` | "sleeve" | "tray" | "trayPush" | "trayInside" | "strikeStrip" | "grip" | "head" | "leftButton" | "rightButton";
  export type CardDeckDimension = "cardWidth" | "cardLength" | "cardThickness" | "corner" | "margin" | "cut" | "fanInset" | "fanAngle" | "mass";
  export type SingleCardDimension = Exclude<CardDeckDimension, "cut" | "fanAngle">;
  export type CardHandDimension = Exclude<CardDeckDimension, "cut">;
  export type MatchStickDimension = "stickLength" | "stickWidth" | "headLength" | "headDiameter" | "mass";
  export type MatchboxDimension = MatchStickDimension | "width" | "height" | "length" | "wall" | "play" | "strikeLength" | "strikeThickness" | "trayTravel";
  export type ChessClockDimension = "width" | "height" | "depth" | "caseCorner" | "displayRise" | "displayWidth" | "displayHeight" | "buttonDiameter" | "buttonRise" | "buttonTravel" | "mass";
  export type Dimension = "cards" | "matches" | CardDeckDimension | MatchboxDimension | ChessClockDimension;
  export interface IHeadStation { readonly along: number; readonly out: number }
  export interface ISign { readonly width: number; readonly height: number; readonly bar: number; readonly gap: number; readonly dots: number }
  export type Reading = `${number}:${number}` | `${number}:${number}:${number}`;
  export type Deck<T> = IAutoMovieResult<readonly T[], IAutoMovieArchetypeError>;
  export const COLORS = TABLETOP_SOCIAL_PROPS_COLORS;
  export type Colored = keyof typeof COLORS;
  export const HEAD: readonly IHeadStation[] = TABLETOP_SOCIAL_PROPS_HEAD;
  export const SIGN: Readonly<ISign> = TABLETOP_SOCIAL_PROPS_SIGN;
  export const REFERENCE: Readonly<{
    cardDeck: Readonly<Record<CardDeckDimension, number>> & Readonly<{ cards: number }>;
    cardHand: Readonly<Record<CardHandDimension, number>> & Readonly<{ cards: number }>;
    singleCard: Readonly<Record<SingleCardDimension, number>>;
    matchbox: Readonly<Record<MatchboxDimension, number>> & Readonly<{ matches: number }>;
    matchStick: Readonly<Record<MatchStickDimension, number>>;
    chessClock: Readonly<Record<ChessClockDimension, number>>;
  }> = TABLETOP_SOCIAL_PROPS_REFERENCE;
  export const CHOICES = { kind: ["cardDeck", "cardHand", "singleCard", "matchbox", "matchStick", "chessClock"] as const } as const;
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  export interface ISharedPartParams { readonly colors?: Readonly<Partial<Record<Colored, string>>>; readonly kg?: number }
  export interface ICardDeckPartParams extends ISharedPartParams, Readonly<Partial<Record<Exclude<CardDeckDimension, "mass">, PartMeasure>>> { readonly kind?: "cardDeck"; readonly cards?: number }
  export interface ICardHandPartParams extends ISharedPartParams, Readonly<Partial<Record<Exclude<CardHandDimension, "mass">, PartMeasure>>> { readonly kind: "cardHand"; readonly cards?: number }
  export interface ISingleCardPartParams extends ISharedPartParams, Readonly<Partial<Record<Exclude<SingleCardDimension, "mass">, PartMeasure>>> { readonly kind: "singleCard" }
  export interface IMatchboxPartParams extends ISharedPartParams, Readonly<Partial<Record<Exclude<MatchboxDimension, "mass">, PartMeasure>>> { readonly kind: "matchbox"; readonly matches?: number; readonly head?: readonly IHeadStation[] }
  export interface IMatchStickPartParams extends ISharedPartParams, Readonly<Partial<Record<Exclude<MatchStickDimension, "mass">, PartMeasure>>> { readonly kind: "matchStick"; readonly head?: readonly IHeadStation[] }
  export interface IChessClockPartParams extends ISharedPartParams, Readonly<Partial<Record<Exclude<ChessClockDimension, "mass">, PartMeasure>>> {
    readonly kind: "chessClock";
    readonly reading?: Readonly<Partial<Record<"left" | "right", Reading>>>;
    readonly sign?: Readonly<Partial<ISign>>;
  }
  export type IPartParams = ICardDeckPartParams | ICardHandPartParams | ISingleCardPartParams | IMatchboxPartParams | IMatchStickPartParams | IChessClockPartParams;
  export interface IDeckOfCardsPartParams extends Omit<ISingleCardPartParams, "kind"> { readonly cards: number; readonly id?: string }
  export interface IParams { readonly location?: unknown; readonly id?: string; readonly kind?: string; readonly [key: string]: unknown }
  /** Declare a tabletop prop on the origin. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareTabletopSocialPropsPart(params);
  }
  /** Declare a deck whose every card is an independent part model. */
  export function deckOfCards(
    collection: IAutoMovieCompilerCollection,
    params: IDeckOfCardsPartParams,
  ): Deck<IAutoMoviePartModel> {
    return declareDeckOfCardsPart(collection, params);
  }
}
