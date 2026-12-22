import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { authoredLimit } from "../hobby-geometry/hobbyGeometry";

type Dimension = AutoMovieArchetypeTabletopSocialProps.Dimension;

const LENGTH = authoredLimit<Dimension>("m");
const MASS = authoredLimit<Dimension>("kg");

/**
 * The limits of each prop's measurements. A prop refuses a measurement that
 * only another prop has.
 */
export const TABLETOP_SOCIAL_PROPS_OPTIONS: Readonly<
  Record<
    AutoMovieArchetypeTabletopSocialProps.Kind,
    IAutoMovieModelOption<Dimension>
  >
> = {
  cardDeck: {
    limits: {
      cardWidth: LENGTH,
      cardLength: LENGTH,
      deckThickness: LENGTH,
      cardThickness: LENGTH,
      cut: LENGTH,
      fanInset: LENGTH,
      mass: MASS,
    },
  },
  matchbox: {
    limits: {
      width: LENGTH,
      height: LENGTH,
      length: LENGTH,
      wall: LENGTH,
      trayTravel: LENGTH,
      stickLength: LENGTH,
      stickWidth: LENGTH,
      headLength: LENGTH,
      headDiameter: LENGTH,
      mass: MASS,
    },
  },
  chessClock: {
    limits: {
      width: LENGTH,
      height: LENGTH,
      depth: LENGTH,
      dialDiameter: LENGTH,
      buttonDiameter: LENGTH,
      buttonRise: LENGTH,
      buttonTravel: LENGTH,
      mass: MASS,
    },
  },
};
