import type { ISingleAxleSupport } from "./ISingleAxleSupport";
import type { Ground } from "./Ground";

/**
 * A single-axle tow over authored ground. It is `singleAxle`, but the wheels
 * stand on the plane `ground` reads under the axle instead of on the trajectory's
 * ground.
 */
export interface ITerrainOptions {
  /** Names this mode; optional. */
  type?: "terrain";

  /** Not admitted: a single axle has no steering front axle. */
  front?: never;

  /** The declared axle. */
  support: ISingleAxleSupport;

  /** Reads the ground plane under the axle. */
  ground: Ground;
}
