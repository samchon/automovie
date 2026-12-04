import type { IFront } from "./IFront";
import type { IFixedGroundSupport } from "./IFixedGroundSupport";

/**
 * A two-axle tow whose rear and front axles both stay on the ground. The
 * front axle steers, and a drawbar hinge, when declared, takes up changes in
 * hitch height.
 */
export interface IFixedGroundOptions<Id extends string> {
  /** Names this mode; optional. */
  type?: "fixedGround";

  /** The steering front axle. When given, it must match the one in `support`. */
  front?: IFront<Id>;

  /** The declared axles and drawbar hinge. */
  support: IFixedGroundSupport<Id>;

  /** Not admitted in this mode. */
  ground?: never;
}
