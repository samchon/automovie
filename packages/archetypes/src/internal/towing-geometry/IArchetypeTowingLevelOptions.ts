import type { IArchetypeTowingFront } from "./IArchetypeTowingFront";

/**
 * A level tow. The trailer has no declared wheel support, so the coupling
 * must stay at its rest height above the trajectory; a hitch that rises or falls
 * is refused.
 */
export interface IArchetypeTowingLevelOptions<Id extends string> {
  /** Names this mode; optional. */
  type?: "level";

  /**
   * The steering front axle, for a four-wheeled vehicle; absent for one towed
   * link.
   */
  front?: IArchetypeTowingFront<Id>;

  /** Not admitted in this mode. */
  support?: never;

  /** Not admitted in this mode. */
  ground?: never;
}
