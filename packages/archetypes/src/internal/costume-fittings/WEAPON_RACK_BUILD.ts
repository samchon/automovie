import type { AutoMovieArchetypeWeaponRack } from "../../models/weapons/AutoMovieArchetypeWeaponRack";

/**
 * The recesses, the slots and the color of a weapon rack. Both makers read have
 * six slots. The rest is authored: a seat takes a bat's barrel and a notch its handle or
 * a sword's blade.
 */
export const WEAPON_RACK_BUILD: AutoMovieArchetypeWeaponRack.IBuild = {
  seat: { width: 0.07, depth: 0.07, recess: 0.01 },
  notch: { width: 0.05, depth: 0.012 },
  slots: 6,
  color: "#5a3e2b",
};
