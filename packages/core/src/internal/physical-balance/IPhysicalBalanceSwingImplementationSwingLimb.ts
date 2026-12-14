import type { AutoMovieCorePhysicalStanceSwing } from "../../physics/AutoMovieCorePhysicalStanceSwing";
import type { AutoMovieCoreXpbdBody } from "../../physics/AutoMovieCoreXpbdBody";

/**
 * One support limb with its endpoint's native segment.
 */
export interface IPhysicalBalanceSwingImplementationSwingLimb {
  read: ReturnType<typeof AutoMovieCorePhysicalStanceSwing.prepareSwingLeg>;
  rigid: AutoMovieCoreXpbdBody;
}
