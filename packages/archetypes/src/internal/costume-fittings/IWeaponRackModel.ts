import type { AutoMovieArchetypeWeaponRack } from "../../weapons/AutoMovieArchetypeWeaponRack";

export interface IWeaponRackModel {
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeWeaponRack.Dimension, number>>
  >;
}
