import type { IAutoMovieCompilerCollection, IAutoMoviePartModel } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { looseCards } from "../tabletop-social-props/looseCards";

/** As many equal cards as the deck has, each a part model of its own, the lowest first. */
export function declareDeckOfCards(
  collection: IAutoMovieCompilerCollection,
  params: AutoMovieArchetypeTabletopSocialProps.IDeckOfCardsPartParams,
  make: typeof AutoMovieArchetypeTabletopSocialProps.part,
): AutoMovieArchetypeTabletopSocialProps.Deck<IAutoMoviePartModel> {
  const { cards, id = "card", ...card } = params;
  return looseCards(collection, cards, (index) =>
    AutoMovieArchetypePart.model(
      `${id}${index}`,
      AutoMovieArchetypePart.use(make({ ...card, kind: "singleCard" })),
    ),
  );
}
