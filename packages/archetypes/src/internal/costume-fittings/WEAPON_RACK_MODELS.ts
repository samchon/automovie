import type { AutoMovieArchetypeWeaponRack } from "../../models/weapons/AutoMovieArchetypeWeaponRack";

/**
 * Two sold six-sword stands, metres. The second's base thickness is not
 * published, so the author supplies it.
 *
 * @reference Medieval Extreme, Wooden sword display stand for 6 swords,
 *   https://medievalextreme.com/medieval-furniture/wooden-sword-display-stand-for-6-swords-6-slot-sword-holder/:
 *   the 66 x 23 x 3 cm base and the 84 cm height.
 * @reference SHEIN, Gladney adjustable 6-slot floor sword stand,
 *   https://www.shein.tw/gladney-Adjustable-6-Slot-Floor-Sword-Stand-Bamboo-Rack-Matte-Black-Vertical-Display-For-Katanas-Tantos-Replicas-Up-To-55lbs-p-389724431.html:
 *   69.5 x 22 x 66 cm.
 */
export const WEAPON_RACK_MODELS: Readonly<
  Record<
    AutoMovieArchetypeWeaponRack.Model,
    Readonly<Partial<Record<AutoMovieArchetypeWeaponRack.Dimension, number>>>
  >
> = {
  medievalExtreme: { width: 0.66, depth: 0.23, height: 0.84, base: 0.03 },
  gladney: { width: 0.695, depth: 0.22, height: 0.66 },
};
