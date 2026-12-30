import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { quotient } from "../authored-measures/quotient";
import { FIELD_GUN_TUBE } from "../firearm-geometry/FIELD_GUN_TUBE";

/**
 * Estimated sizes of the 32-pounder of 56 cwt on its four-truck carriage.
 *
 * No outside diameter was read, but its weight, length and bore were. In cast iron with the
 * taper of the 6-pdr they ask for a tube three bores thick. The cheeks leave it that room in
 * a carriage of the estimated width.
 */
export const NAVAL_GUN_SIZES: Readonly<AutoMovieArchetypeCannon.INavalGunBuild> = {
  tube: 3,
  muzzle: quotient<never>(FIELD_GUN_TUBE.swell, FIELD_GUN_TUBE.breech),
  bottom: 1,
  trunnion: 0.1,
  trunnionWidth: 1,
  truckWidth: 0.5,
  carriage: {
    length: 1.8,
    width: 0.9,
    height: 0.6,
    cheek: 0.17,
    floor: 0.15,
    trucks: 0.7,
  },
  elevation: 10,
  depression: 5,
  vent: 0.05,
};
