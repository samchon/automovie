import type {
  IAutoMovieArchetypeError,
  IAutoMovieCompilerCollection,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartModel,
  IAutoMovieResult,
} from "@automovie/interface";

import { declareDeckOfCardsPart } from "../../internal/templates/tabletopsocialprops/declareDeckOfCardsPart";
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
  export const COLORS = {
    face: "#f3efe4", back: "#7a1f2b", stick: "#d8b37a", head: "#7d1f1a", sleeve: "#b83c2e",
    tray: "#d9c7a0", strike: "#4b3626", case: "#2b2f36", display: "#b9c4a8", digits: "#1d211a", button: "#d8dade",
  } as const;
  export type Colored = keyof typeof COLORS;
  export const HEAD: readonly IHeadStation[] = [
    { along: 0, out: 0.7 }, { along: 0.25, out: 1 }, { along: 0.6, out: 0.95 }, { along: 0.85, out: 0.65 }, { along: 1, out: 0.3 },
  ];
  export const SIGN: Readonly<ISign> = { width: 0.36, height: 0.66, bar: 0.08, gap: 0.1, dots: 0.26 };
  export const REFERENCE: Readonly<{
    cardDeck: Readonly<Record<CardDeckDimension, number>> & Readonly<{ cards: number }>;
    cardHand: Readonly<Record<CardHandDimension, number>> & Readonly<{ cards: number }>;
    singleCard: Readonly<Record<SingleCardDimension, number>>;
    matchbox: Readonly<Record<MatchboxDimension, number>> & Readonly<{ matches: number }>;
    matchStick: Readonly<Record<MatchStickDimension, number>>;
    chessClock: Readonly<Record<ChessClockDimension, number>>;
  }> = {
    cardDeck: { cards: 52, cardWidth: 0.063, cardLength: 0.088, cardThickness: 0.0003, cut: 0.075, fanInset: 0.008, fanAngle: 110, corner: 0.003, margin: 0.003, mass: 0.095 },
    singleCard: { cardWidth: 0.063, cardLength: 0.088, cardThickness: 0.0003, fanInset: 0.008, corner: 0.003, margin: 0.003, mass: 0.0018 },
    cardHand: { cards: 5, cardWidth: 0.063, cardLength: 0.088, cardThickness: 0.0003, fanInset: 0.012, fanAngle: 60, corner: 0.003, margin: 0.003, mass: 0.009 },
    matchbox: { matches: 9, width: 0.036, height: 0.015, length: 0.053, wall: 0.001, play: 0.00025, strikeLength: 0.045, strikeThickness: 0.0002, trayTravel: 0.035, stickLength: 0.045, stickWidth: 0.0022, headLength: 0.006, headDiameter: 0.0034, mass: 0.007 },
    matchStick: { stickLength: 0.045, stickWidth: 0.0022, headLength: 0.006, headDiameter: 0.0034, mass: 0.00013 },
    chessClock: { width: 0.2, height: 0.085, depth: 0.07, caseCorner: 0.007, displayRise: 0.0018, displayWidth: 0.07, displayHeight: 0.035, buttonDiameter: 0.036, buttonRise: 0.012, buttonTravel: 0.006, mass: 0.35 },
  };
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
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareTabletopSocialPropsPart(params, REFERENCE, COLORS, HEAD, SIGN);
  }
  /** Declare a deck whose every card is an independent part model. */
  export function deckOfCards(
    collection: IAutoMovieCompilerCollection,
    params: IDeckOfCardsPartParams,
  ): Deck<IAutoMoviePartModel> {
    return declareDeckOfCardsPart(collection, params, part);
  }
}
