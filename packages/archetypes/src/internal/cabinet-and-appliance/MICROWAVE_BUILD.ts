import type { AutoMovieArchetypeMicrowave } from "../../models/architecture/interior/AutoMovieArchetypeMicrowave";
import { APPLIANCE_LOOK } from "./APPLIANCE_LOOK";

/**
 * The authored build of a microwave, its handle and keys among it. The maker's
 * sheet gives none of it; floor
 * and side take half of what cavity and cabinet differ by in height, and the
 * door half of what they differ by in depth.
 */
export const MICROWAVE_BUILD: AutoMovieArchetypeMicrowave.IBuild = {
  bodyColor: APPLIANCE_LOOK.white,
  darkColor: APPLIANCE_LOOK.dark,
  metalColor: APPLIANCE_LOOK.metal,
  keyColor: APPLIANCE_LOOK.white,
  floor: 0.04,
  side: 0.04,
  door: 0.0225,
  gap: 0.002,
  swing: 90,
  handle: { length: 0.16, radius: 0.007, inset: 0.025, stand: 0.035 },
  keys: { columns: 3, rows: 4, pitch: 0.03, size: 0.022, depth: 0.002, travel: 0.001 },
};
