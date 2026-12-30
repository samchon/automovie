import type { IAutoMovieCompilerCollection, IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { looseCards } from "./looseCards";

/** As many equal cards as the deck has, each a model of its own, lowest first. */
export function createSingleCards(
  collection: IAutoMovieCompilerCollection,
  params: AutoMovieArchetypeTabletopSocialProps.ISingleCardsParams,
  create: typeof AutoMovieArchetypeTabletopSocialProps.create,
  seed?: number,
): AutoMovieArchetypeTabletopSocialProps.Deck<IAutoMovieModelDeclaration<
  AutoMovieArchetypeTabletopSocialProps.Affordance,
  AutoMovieArchetypeTabletopSocialProps.Dimension
>> {
  const { cards, id, ...card } = params;
  return looseCards(collection, cards, (index) =>
    create(
      { ...card, kind: "singleCard", id: `${id ?? "card"}${index}` },
      seed,
    ),
  );
}
