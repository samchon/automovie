import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { requireStockArchetype } from "../seeded-parameters/requireStockArchetype";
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
): AutoMovieArchetype.IConstruction<StorageMechanismsBookcaseContact, AutoMovieArchetypeStorage.Dimension> {
  const admitted = drawStorageMechanisms<StorageMechanismsBookcaseContact>(
    "bookcase",
    params,
    seed,
  );
  if (!admitted.success) return { ...admitted, value: null };
  const { builder, d } = requireStockArchetype(admitted);
  bookcaseStorageConstruction(builder, d);
  return { success: true, value: builder.build(d.mass!) };
}
