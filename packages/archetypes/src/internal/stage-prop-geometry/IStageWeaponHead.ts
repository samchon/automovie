import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStageWeaponProp } from "../../models/props/equipment/AutoMovieArchetypeStageWeaponProp";

/** What a stage weapon carries on its shaft. */
export interface IStageWeaponHead extends Pick<
  IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageWeaponProp.Affordance,
    AutoMovieArchetypeStageWeaponProp.Dimension
  >,
  "parts" | "connections" | "joints" | "sites"
> {
  /** Length of the shaft, as a share of the display height. */
  shaft: number;
}
