import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { FIELD_GUN_TUBE } from "../firearm-geometry/FIELD_GUN_TUBE";

/*
 * The naval gun, the mortar and the swivel gun, built on their read figures: a
 * 32-pounder of 56 cwt on a four-truck carriage, a mortar on its bed at its
 * fixed 45 degrees, and a swivel gun on its yoke.
 *
 * Each stands on level ground or deck, its muzzle toward `+Z`. `muzzle` is the
 * muzzle's face and `vent` the vent's orifice, sockets, `+Y` out; a naval gun's
 * tube turns on `elevation`, a hinge on its trunnions' axis, and its trucks
 * stand under the carriage's cheeks; a mortar's tube is fixed on its bed at 45
 * degrees.
 */
/** Estimated sizes of the naval gun, the mortar and the swivel gun. */
export const CANNON_PIECES_SIZES: Readonly<
  AutoMovieArchetypeCannon.INavalGunBuild &
    AutoMovieArchetypeCannon.IMortarBuild &
    AutoMovieArchetypeCannon.ISwivelGunBuild
> = {
  tube: 2,
  // An estimate, the taper of the 6-pdr: no outside diameter of these three pieces was read.
  muzzle: FIELD_GUN_TUBE.swell / FIELD_GUN_TUBE.breech,
  bottom: 1,
  trunnion: 0.1,
  trunnionWidth: 1,
  truckWidth: 0.5,
  carriage: {
    length: 1.8,
    width: 0.9,
    height: 0.6,
    cheek: 0.25,
    floor: 0.15,
    trucks: 0.7,
  },
  elevation: 10,
  depression: 5,
  vent: 0.05,
  mortar: 0.4,
  bed: 0.4,
  laid: 45,
  swivel: { pin: 0.15, arm: 0.12, spread: 0.12, tilt: 30, tiller: 0.4 },
  radii: { pin: 0.5, arm: 0.25, tiller: 1 / 3 },
};
