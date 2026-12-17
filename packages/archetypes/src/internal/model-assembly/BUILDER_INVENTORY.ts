import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { IArchetypeInventory } from "./IArchetypeInventory";

/** The builder installs its private accessor once, without retaining any builder. */
export const BUILDER_INVENTORY: {
  read?: <Id extends string, D extends string>(
    builder: AutoMovieArchetypeBuilder<Id, D>,
  ) => IArchetypeInventory<Id>;
} = {};
