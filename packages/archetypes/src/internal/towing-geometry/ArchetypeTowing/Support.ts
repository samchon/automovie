import type { ISingleAxleSupport } from "./ISingleAxleSupport";
import type { IFixedGroundSupport } from "./IFixedGroundSupport";

/**
 * The wheel support a producer declares for its towed vehicle: one axle that
 * lets the body pitch, or two axles that both stay on the ground.
 */
export type Support<Id extends string> =
  | ISingleAxleSupport
  | IFixedGroundSupport<Id>;
