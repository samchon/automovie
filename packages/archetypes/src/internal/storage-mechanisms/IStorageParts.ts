import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";

/** What one trait of a piece of storage adds to its declaration. */
export type IStorageParts = Required<
  Pick<
    IAutoMovieModelDeclaration<
      AutoMovieArchetypeStorage.Affordance,
      AutoMovieArchetypeStorage.Dimension
    >,
    "parts" | "fits" | "connections" | "joints" | "sites" | "repeats" | "relations"
  >
>;
