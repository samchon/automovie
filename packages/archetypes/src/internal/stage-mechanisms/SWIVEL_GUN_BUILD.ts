import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { CANNON_PIECES_SIZES } from "./CANNON_PIECES_SIZES";

/** A swivel gun's authored build: the pieces' own, with a bronze tube. */
export const SWIVEL_GUN_BUILD: Readonly<AutoMovieArchetypeCannon.ISwivelGunBuild> = {
  ...CANNON_PIECES_SIZES,
  tubeColor: "#8c6a3a",
};
