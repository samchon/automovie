import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";

/** One layout of each prop. The sizes are estimates that an author can state over. */
export const TABLETOP_SOCIAL_PROPS_REFERENCE: Readonly<{
  cardDeck: Readonly<
    Record<AutoMovieArchetypeTabletopSocialProps.CardDeckDimension, number>
  > &
    Readonly<{ cards: number }>;
  cardHand: Readonly<
    Record<AutoMovieArchetypeTabletopSocialProps.CardHandDimension, number>
  > &
    Readonly<{ cards: number }>;
  singleCard: Readonly<
    Record<AutoMovieArchetypeTabletopSocialProps.SingleCardDimension, number>
  >;
  matchbox: Readonly<
    Record<AutoMovieArchetypeTabletopSocialProps.MatchboxDimension, number>
  > &
    Readonly<{ matches: number }>;
  matchStick: Readonly<
    Record<AutoMovieArchetypeTabletopSocialProps.MatchStickDimension, number>
  >;
  chessClock: Readonly<
    Record<AutoMovieArchetypeTabletopSocialProps.ChessClockDimension, number>
  >;
}> = {
  cardDeck: {
    cards: 52,
    cardWidth: 0.063,
    cardLength: 0.088,
    cardThickness: 0.0003,
    cut: 0.075,
    fanInset: 0.008,
    fanAngle: 110,
    corner: 0.003,
    margin: 0.003,
    mass: 0.095,
  },
  singleCard: {
    cardWidth: 0.063,
    cardLength: 0.088,
    cardThickness: 0.0003,
    fanInset: 0.008,
    corner: 0.003,
    margin: 0.003,
    mass: 0.0018,
  },
  cardHand: {
    cards: 5,
    cardWidth: 0.063,
    cardLength: 0.088,
    cardThickness: 0.0003,
    fanInset: 0.012,
    fanAngle: 60,
    corner: 0.003,
    margin: 0.003,
    mass: 0.009,
  },
  matchbox: {
    matches: 9,
    width: 0.036,
    height: 0.015,
    length: 0.053,
    wall: 0.001,
    play: 0.00025,
    strikeLength: 0.045,
    strikeThickness: 0.0002,
    trayTravel: 0.035,
    stickLength: 0.045,
    stickWidth: 0.0022,
    headLength: 0.006,
    headDiameter: 0.0034,
    mass: 0.007,
  },
  matchStick: {
    stickLength: 0.045,
    stickWidth: 0.0022,
    headLength: 0.006,
    headDiameter: 0.0034,
    mass: 0.00013,
  },
  chessClock: {
    width: 0.2,
    height: 0.085,
    depth: 0.07,
    caseCorner: 0.007,
    displayRise: 0.0018,
    displayWidth: 0.07,
    displayHeight: 0.035,
    buttonDiameter: 0.036,
    buttonRise: 0.012,
    buttonTravel: 0.006,
    mass: 0.35,
  },
};
