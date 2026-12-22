import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";

/** Authored layouts for each prop; no product was measured. */
export const TABLETOP_SOCIAL_PROPS_REFERENCE: Readonly<{
  cardDeck: Readonly<
    Record<AutoMovieArchetypeTabletopSocialProps.CardDeckDimension, number>
  >;
  matchbox: Readonly<
    Record<AutoMovieArchetypeTabletopSocialProps.MatchboxDimension, number>
  >;
  chessClock: Readonly<
    Record<AutoMovieArchetypeTabletopSocialProps.ChessClockDimension, number>
  >;
}> = {
  cardDeck: {
    cardWidth: 0.063,
    cardLength: 0.088,
    deckThickness: 0.017,
    cardThickness: 0.0003,
    cut: 0.075,
    fanInset: 0.008,
    mass: 0.095,
  },
  matchbox: {
    width: 0.036,
    height: 0.015,
    length: 0.053,
    wall: 0.001,
    trayTravel: 0.035,
    stickLength: 0.045,
    stickWidth: 0.0022,
    headLength: 0.006,
    headDiameter: 0.0034,
    mass: 0.012,
  },
  chessClock: {
    width: 0.2,
    height: 0.1,
    depth: 0.06,
    dialDiameter: 0.062,
    buttonDiameter: 0.028,
    buttonRise: 0.012,
    buttonTravel: 0.008,
    mass: 0.45,
  },
};
