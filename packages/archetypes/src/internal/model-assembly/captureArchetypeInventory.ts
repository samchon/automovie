import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { BUILDER_INVENTORY } from "./BUILDER_INVENTORY";
import type { IArchetypeInventory } from "./IArchetypeInventory";

/**
 * Run one known producer on a private builder. The producer must neither
 * publish nor retain the builder. Copy mutable declarations before publication.
 */
export function captureArchetypeInventory<Id extends string, D extends string>(
  props: AutoMovieArchetypeBuilder.IProps<D>,
  emit: (builder: AutoMovieArchetypeBuilder<Id, D>) => void,
): IArchetypeInventory<Id> {
  const builder: AutoMovieArchetypeBuilder<Id, D> = new AutoMovieArchetypeBuilder(
    props,
  );
  emit(builder);
  return BUILDER_INVENTORY.read!(builder);
}
