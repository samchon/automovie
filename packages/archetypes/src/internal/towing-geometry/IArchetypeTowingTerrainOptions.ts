import type { IArchetypeTowingSingleAxleSupport } from "./IArchetypeTowingSingleAxleSupport";
import type { ArchetypeTowingGround } from "./ArchetypeTowingGround";

/**
 * A single-axle tow over authored ground. It is `singleAxle`, but the wheels
 * stand on the plane `ground` reads under the axle instead of on the trajectory's
 * ground.
 */
export interface IArchetypeTowingTerrainOptions {
  /** Names this mode; optional. */
  type?: "terrain";

  /** Not admitted: a single axle has no steering front axle. */
  front?: never;

  /** The declared axle. */
  support: IArchetypeTowingSingleAxleSupport;

  /** Reads the ground plane under the axle. */
  ground: ArchetypeTowingGround;
}
