import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeStorage } from "../../../furniture/AutoMovieArchetypeStorage";
import * as StorageConstruction from "../StorageConstruction";

import type { HingedKind } from "./HingedKind";
import type { HingedContact } from "./HingedContact";
import { draw } from "./draw";

/**
 * Build a hinged wardrobe or locker with the matching supported travel.
 */
export function hinged(
  kind: HingedKind,
  params: Omit<AutoMovieArchetypeStorage.IParams, "kind">,
  seed?: number,
): AutoMovieArchetype<HingedContact, AutoMovieArchetypeStorage.Dimension> {
  const { builder, d }: ReturnType<typeof draw<HingedContact>> =
    draw<HingedContact>(kind, params, seed);
  StorageConstruction[kind](builder, d);
  return builder.build(d.mass!, kind === "locker" ? { rests: "steel" } : {});
}
