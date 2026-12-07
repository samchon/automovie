import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeStorage } from "../../furniture/AutoMovieArchetypeStorage";
import type { StorageMechanismsBookcaseContact } from "./StorageMechanismsBookcaseContact";
import { bookcaseStorageConstruction } from "./bookcaseStorageConstruction";
import { drawStorageMechanisms } from "./drawStorageMechanisms";

/**
 * Build a bookcase with open, visible shelf supports.
 */
export function bookcaseStorageMechanisms(
  params: Omit<AutoMovieArchetypeStorage.IParams, "kind">,
  seed?: number,
): AutoMovieArchetype<StorageMechanismsBookcaseContact, AutoMovieArchetypeStorage.Dimension> {
  const { builder, d }: ReturnType<typeof drawStorageMechanisms<StorageMechanismsBookcaseContact>> =
    drawStorageMechanisms<StorageMechanismsBookcaseContact>(
      "bookcase",
      params,
      seed,
    );
  bookcaseStorageConstruction(builder, d);
  return builder.build(d.mass!);
}
