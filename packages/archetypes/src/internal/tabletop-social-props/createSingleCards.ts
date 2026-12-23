import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { createSingleCard } from "./createSingleCard";

/** As many equal cards as the deck has, each a model of its own, lowest first. */
export function createSingleCards(
  params: AutoMovieArchetypeTabletopSocialProps.ISingleCardsParams,
  seed?: number,
): readonly IAutoMovieModelDeclaration<
  AutoMovieArchetypeTabletopSocialProps.Affordance,
  AutoMovieArchetypeTabletopSocialProps.Dimension
>[] {
  const { cards, id, ...card } = params;
  return Array.from({ length: cards }, (_, i) =>
    createSingleCard(
      { ...card, kind: "singleCard", id: `${id ?? "card"}${i}` },
      seed,
    ),
  );
}
