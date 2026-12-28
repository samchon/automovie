import type { IAutoMoviePartAssembly, IAutoMoviePartModel } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { declareSingleCardPart } from "./declareSingleCardPart";

/** As many equal cards as the deck has, each a part model of its own, the lowest first. */
export function declareDeckOfCards(
  params: AutoMovieArchetypeTabletopSocialProps.IDeckOfCardsPartParams,
  reference: (typeof AutoMovieArchetypeTabletopSocialProps.REFERENCE)["singleCard"],
): readonly IAutoMoviePartModel[] {
  const { cards, id = "card", ...card } = params;
  const part: IAutoMoviePartAssembly = declareSingleCardPart(card, reference);
  return Array.from({ length: cards }, (_, index) =>
    AutoMovieArchetypePart.model(`${id}${index}`, AutoMovieArchetypePart.use(part)),
  );
}
