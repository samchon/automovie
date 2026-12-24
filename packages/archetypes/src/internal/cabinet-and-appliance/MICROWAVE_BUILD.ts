import type { AutoMovieArchetypeMicrowave } from "../../models/architecture/interior/AutoMovieArchetypeMicrowave";
import { APPLIANCE_LOOK } from "./APPLIANCE_LOOK";

/**
 * The authored build of a microwave. The maker's sheet gives none of it; floor
 * and side take half of what cavity and cabinet differ by in height, and the
 * door half of what they differ by in depth.
 */
export const MICROWAVE_BUILD: AutoMovieArchetypeMicrowave.IBuild = {
  bodyColor: APPLIANCE_LOOK.white,
  darkColor: APPLIANCE_LOOK.dark,
  floor: 0.04,
  side: 0.04,
  door: 0.0225,
  gap: 0.002,
  swing: 90,
};
