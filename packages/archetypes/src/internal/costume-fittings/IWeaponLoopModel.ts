import type { AutoMovieArchetypeWeaponLoop } from "../../weapons/AutoMovieArchetypeWeaponLoop";

export interface IWeaponLoopModel {
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeWeaponLoop.Dimension, number>>
  >;
}
