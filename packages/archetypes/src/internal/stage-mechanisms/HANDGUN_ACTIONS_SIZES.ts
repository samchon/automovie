import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";
import { FIREARM_FLINTLOCK } from "./FIREARM_FLINTLOCK";
import { HANDGUN_RACK } from "./HANDGUN_RACK";

/** Authored places and sizes of a handgun's build. */
export const HANDGUN_ACTIONS_SIZES: Readonly<AutoMovieArchetypeHandgun.IBuild> = {
  bore: 0.015,
  barrel: 0.0075,
  grip: 0.03,
  density: 0.5,
  trigger: { width: 0.008, height: 0.02, depth: 0.006, drop: 0.02 },
  calibre: 0.009,
  well: 0.004,
  sheet: 0.001,
  rail: { height: 0.012, short: 0.03 },
  slide: {
    height: 0.028,
    behind: 0.02,
    pinch: 0.03,
    sight: 0.01,
    face: 0.085,
    port: 0.024,
    rack: HANDGUN_RACK,
  },
  revolverBore: 0.0115,
  chambers: 0.012,
  chamber: 0.0136,
  cylinder: 0.04,
  frame: 0.03,
  strap: { width: 0.014, lap: 0.01 },
  spur: 0.045,
  hammer: 0.004,
  tip: 0.015,
  door: { thickness: 0.004, height: 0.0128, length: 0.015 },
  gate: 90,
  stock: 0.03,
  fore: 0.5,
  wall: 0.004,
  windage: 0.0006,
  plug: 0.012,
  lock: FIREARM_FLINTLOCK,
};
