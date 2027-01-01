import { AutoMovieArchetypeTabletopCard } from "../../../templates/props/AutoMovieArchetypeTabletopCard";
import type {
  IAutoMovieArchetypeError,
  IAutoMovieCompilerCollection,
  IAutoMoviePartAssembly,
  IAutoMoviePartModel,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeTabletopSocialProps } from "../../../templates/props/AutoMovieArchetypeTabletopSocialProps";

/** Declare a deck whose every card is an independent part model. */
export function declareDeckOfCardsPart(
  collection: IAutoMovieCompilerCollection,
  params: AutoMovieArchetypeTabletopSocialProps.IDeckOfCardsPartParams,
): IAutoMovieResult<readonly IAutoMoviePartModel[], IAutoMovieArchetypeError> {
  const { cards, id = "card", ...card } = params;
  const maximum = 0xffff_ffff;
  let definition: IAutoMoviePartAssembly | undefined;
  const result = collection(cards, 0, maximum, (index) => {
    definition ??= AutoMovieArchetypeTabletopCard.part({ ...card, kind: "singleCard" });
    return AutoMovieArchetypePart.model(`${id}${index}`, AutoMovieArchetypePart.use(definition));
  });
  if (!result.success) {
    return {
      success: false,
      value: [],
      errors: [
        {
          domain: "archetype",
          kind: "parameter",
          severity: "error",
          path: "cards",
          value: cards,
          expected: `An integer from 0 to ${maximum}.`,
          reason: "Each card needs an index in the collection.",
          fix: "Pass a whole number of cards within the collection bounds.",
          archetype: "tabletopSocialProps",
          axis: "cards",
          feasible: { kind: "range", unit: "", minimum: 0, maximum, whole: true },
        },
      ],
    };
  }
  return { success: true, value: result.value };
}
