import type { AutoMovieArchetypeStageBayonet } from "../../weapons/AutoMovieArchetypeStageBayonet";

/**
 * The bayonet's unread proportions, metres: provisional estimates for a Land
 * Pattern socket bayonet until a measured record is read, such as the
 * Smithsonian's socket-bayonet scabbard (NMAH 1050670), whose page refused
 * automated reading on 2026-11-21, or a Royal Armouries socket bayonet.
 */
export const STAGE_BAYONET_ESTIMATES: Readonly<AutoMovieArchetypeStageBayonet.IEstimates> = {
  blade: 0.43,
  socket: 0.1,
  crank: 0.02,
  width: 0.022,
  wall: 0.0015,
  gap: 0.0005,
};
