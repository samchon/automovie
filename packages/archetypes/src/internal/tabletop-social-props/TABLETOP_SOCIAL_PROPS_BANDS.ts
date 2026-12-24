import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";

/** No kind has a sourced measurement range; every measurement is authored. */
export const TABLETOP_SOCIAL_PROPS_BANDS: Readonly<
  Record<
    AutoMovieArchetypeTabletopSocialProps.Kind,
    Readonly<
      Partial<
        Record<
          AutoMovieArchetypeTabletopSocialProps.Dimension,
          IAutoMovieModelBand
        >
      >
    >
  >
> = {
  cardDeck: {},
  cardHand: {},
  singleCard: {},
  matchbox: {},
  matchStick: {},
  chessClock: {},
};
