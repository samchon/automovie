import type { AutoMovieArchetypeStageBayonet } from "../../models/weapons/AutoMovieArchetypeStageBayonet";
import { STAGE_BAYONET_MASS } from "./STAGE_BAYONET_MASS";

/**
 * Authored sizes of a Land Pattern socket bayonet, metres, and its mass. The
 * slot takes the stud of `AutoMovieArchetypeLongGun.LOCK`.
 */
export const STAGE_BAYONET_SIZES: Readonly<AutoMovieArchetypeStageBayonet.IBuild> = {
  blade: 0.43,
  socket: 0.1,
  crank: 0.02,
  width: 0.022,
  wall: 0.0015,
  gap: 0.0005,
  slot: 0.006,
  slotEnd: 0.026,
  mass: STAGE_BAYONET_MASS,
};
