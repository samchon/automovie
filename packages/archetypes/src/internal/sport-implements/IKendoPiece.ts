import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeKendoArmour } from "../../models/sport/equipment/AutoMovieArchetypeKendoArmour";

/** What one piece of the armour brings to its model. */
export type IKendoPiece = Pick<
  IAutoMovieModelDeclaration<
    AutoMovieArchetypeKendoArmour.Affordance,
    AutoMovieArchetypeKendoArmour.Dimension
  >,
  "parts" | "repeats" | "connections" | "joints" | "sites" | "relations"
>;
