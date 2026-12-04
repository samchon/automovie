import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeStorage } from "../../../furniture/AutoMovieArchetypeStorage";
import * as StorageConstruction from "../StorageConstruction";

import type { SlidingKind } from "./SlidingKind";
import type { SlidingContact } from "./SlidingContact";
import { draw } from "./draw";

/**
 * Build a unit with drawers and carried pull grips.
 */
export function sliding(
  kind: SlidingKind,
  params: Omit<AutoMovieArchetypeStorage.IParams, "kind">,
  seed?: number,
): AutoMovieArchetype<SlidingContact, AutoMovieArchetypeStorage.Dimension> {
  const { builder, d }: ReturnType<typeof draw<SlidingContact>> =
    draw<SlidingContact>(kind, params, seed);
  StorageConstruction.drawers(builder, d, StorageConstruction.DRAWERS[kind]);
  return builder.build(d.mass!);
}
