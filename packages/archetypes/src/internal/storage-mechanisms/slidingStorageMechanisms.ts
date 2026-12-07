import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeStorage } from "../../furniture/AutoMovieArchetypeStorage";
import { STORAGE_CONSTRUCTION_DRAWERS } from "./STORAGE_CONSTRUCTION_DRAWERS";
import type { StorageMechanismsSlidingContact } from "./StorageMechanismsSlidingContact";
import type { StorageMechanismsSlidingKind } from "./StorageMechanismsSlidingKind";
import { drawStorageMechanisms } from "./drawStorageMechanisms";
import { drawersStorageConstruction } from "./drawersStorageConstruction";

/**
 * Build a unit with drawers and carried pull grips.
 */
export function slidingStorageMechanisms(
  kind: StorageMechanismsSlidingKind,
  params: Omit<AutoMovieArchetypeStorage.IParams, "kind">,
  seed?: number,
): AutoMovieArchetype<StorageMechanismsSlidingContact, AutoMovieArchetypeStorage.Dimension> {
  const { builder, d }: ReturnType<typeof drawStorageMechanisms<StorageMechanismsSlidingContact>> =
    drawStorageMechanisms<StorageMechanismsSlidingContact>(kind, params, seed);
  drawersStorageConstruction(builder, d, STORAGE_CONSTRUCTION_DRAWERS[kind]);
  return builder.build(d.mass!);
}
