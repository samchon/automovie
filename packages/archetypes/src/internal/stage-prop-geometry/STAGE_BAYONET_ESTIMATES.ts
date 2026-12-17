/**
 * The bayonet's unread proportions, metres: provisional estimates for a Land
 * Pattern socket bayonet until a measured record is read, such as the
 * Smithsonian's socket-bayonet scabbard (NMAH 1050670), whose page refused
 * automated reading on 2026-11-21, or a Royal Armouries socket bayonet.
 */
export const STAGE_BAYONET_ESTIMATES = {
  /** From the shoulder to the tip. */
  blade: 0.43,

  /** The socket tube's length. */
  socket: 0.1,

  /** Between the socket's axis and the blade's. */
  crank: 0.02,

  /** The blade's width at the shoulder. */
  width: 0.022,

  /** The socket tube's wall. */
  wall: 0.0015,

  /** Between the barrel and the socket's bore. */
  gap: 0.0005,
} as const;
