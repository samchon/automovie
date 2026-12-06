import type { IArchetypeTowingSingleAxleSupport } from "./IArchetypeTowingSingleAxleSupport";
import type { IArchetypeTowingFixedGroundSupport } from "./IArchetypeTowingFixedGroundSupport";

/**
 * The wheel support a producer declares for its towed vehicle: one axle that
 * lets the body pitch, or two axles that both stay on the ground.
 */
export type ArchetypeTowingSupport<Id extends string> =
  | IArchetypeTowingSingleAxleSupport
  | IArchetypeTowingFixedGroundSupport<Id>;
