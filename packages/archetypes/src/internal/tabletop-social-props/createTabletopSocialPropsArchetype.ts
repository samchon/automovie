import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { createCardDeck } from "./createCardDeck";
import { createCardHand } from "./createCardHand";
import { createChessClock } from "./createChessClock";
import { createMatchStick } from "./createMatchStick";
import { createMatchbox } from "./createMatchbox";
import { createSingleCard } from "./createSingleCard";

/** Build one tabletop prop through its own builder. */
export function createTabletopSocialPropsArchetype(
  params: AutoMovieArchetypeTabletopSocialProps.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTabletopSocialProps.Affordance,
  AutoMovieArchetypeTabletopSocialProps.Dimension
> {
  switch (params.kind) {
    case "cardDeck":
      return createCardDeck(params, seed);
    case "cardHand":
      return createCardHand(params, seed);
    case "singleCard":
      return createSingleCard(params, seed);
    case "matchbox":
      return createMatchbox(params, seed);
    case "matchStick":
      return createMatchStick(params, seed);
    case "chessClock":
      return createChessClock(params, seed);
  }
}
