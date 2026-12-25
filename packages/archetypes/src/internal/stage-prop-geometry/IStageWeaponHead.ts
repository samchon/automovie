import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStageWeaponProp } from "../../models/props/equipment/AutoMovieArchetypeStageWeaponProp";

/** What a stage weapon carries on its shaft. */
export type IStageWeaponHead = Pick<
  IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageWeaponProp.Affordance,
    AutoMovieArchetypeStageWeaponProp.Dimension
  >,
  "parts" | "fits" | "connections" | "joints" | "sites"
>;
