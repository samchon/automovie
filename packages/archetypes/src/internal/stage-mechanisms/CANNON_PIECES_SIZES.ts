import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { quotient } from "../authored-measures/quotient";
import { FIELD_GUN_TUBE } from "../firearm-geometry/FIELD_GUN_TUBE";

/** Estimated sizes of the mortar on its bed at its fixed 45 degrees and of the swivel gun on its yoke. */
export const CANNON_PIECES_SIZES: Readonly<
  AutoMovieArchetypeCannon.IMortarBuild & AutoMovieArchetypeCannon.ISwivelGunBuild
> = {
  tube: 2,
  // An estimate, the taper of the 6-pdr: no outside diameter of these pieces was read.
  muzzle: quotient<never>(FIELD_GUN_TUBE.swell, FIELD_GUN_TUBE.breech),
  bottom: 1,
  vent: 0.05,
  mortar: 0.4,
  bed: 0.4,
  laid: 45,
  swivel: { pin: 0.15, arm: 0.12, spread: 0.12, tilt: 30, tiller: 0.4 },
  radii: { pin: 0.5, arm: 0.25, tiller: 1 / 3 },
};
