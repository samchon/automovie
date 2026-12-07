import type { IArchetypeTowingFixedGroundSupport } from "./IArchetypeTowingFixedGroundSupport";
import type { IArchetypeTowingFront } from "./IArchetypeTowingFront";

/**
 * A two-axle tow whose rear and front axles both stay on the ground. The
 * front axle steers, and a drawbar hinge, when declared, takes up changes in
 * hitch height.
 */
export interface IArchetypeTowingFixedGroundOptions<Id extends string> {
  /** Names this mode; optional. */
  type?: "fixedGround";

  /** The steering front axle. When given, it must match the one in `support`. */
  front?: IArchetypeTowingFront<Id>;

  /** The declared axles and drawbar hinge. */
  support: IArchetypeTowingFixedGroundSupport<Id>;

  /** Not admitted in this mode. */
  ground?: never;
}
