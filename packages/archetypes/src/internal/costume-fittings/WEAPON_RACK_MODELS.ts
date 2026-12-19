import type { AutoMovieArchetypeWeaponRack } from "../../models/weapons/AutoMovieArchetypeWeaponRack";

/**
 * The stands whole, the default first: Medieval Extreme's 66 x 23 cm base and
 * 84 cm high
 * (https://medievalextreme.com/medieval-furniture/wooden-sword-display-stand-for-6-swords-6-slot-sword-holder/),
 * Gladney's 69.5 x 22 x 66 cm
 * (https://www.shein.tw/gladney-Adjustable-6-Slot-Floor-Sword-Stand-Bamboo-Rack-Matte-Black-Vertical-Display-For-Katanas-Tantos-Replicas-Up-To-55lbs-p-389724431.html).
 */
export const WEAPON_RACK_MODELS: Readonly<
  Record<
    AutoMovieArchetypeWeaponRack.Model,
    Readonly<Partial<Record<AutoMovieArchetypeWeaponRack.Dimension, number>>>
  >
> = {
  medievalExtreme: { width: 0.66, depth: 0.23, height: 0.84 },
  gladney: { width: 0.695, depth: 0.22, height: 0.66 },
};
