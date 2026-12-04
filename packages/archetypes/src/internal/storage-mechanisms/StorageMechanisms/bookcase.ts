import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeStorage } from "../../../furniture/AutoMovieArchetypeStorage";
import * as StorageConstruction from "../StorageConstruction";

import type { BookcaseContact } from "./BookcaseContact";
import { draw } from "./draw";

/**
 * Build a bookcase with open, visible shelf supports.
 */
export function bookcase(
  params: Omit<AutoMovieArchetypeStorage.IParams, "kind">,
  seed?: number,
): AutoMovieArchetype<BookcaseContact, AutoMovieArchetypeStorage.Dimension> {
  const { builder, d }: ReturnType<typeof draw<BookcaseContact>> =
    draw<BookcaseContact>("bookcase", params, seed);
  StorageConstruction.bookcase(builder, d);
  return builder.build(d.mass!);
}
