import type { AutoMovieCorePhysicalStanceSwing } from "../../physics/dynamics/AutoMovieCorePhysicalStanceSwing";
import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";

/**
 * One support limb with its endpoint's native segment.
 */
export interface IPhysicalBalanceSwingImplementationSwingLimb {
  read: ReturnType<typeof AutoMovieCorePhysicalStanceSwing.prepareSwingLeg>;
  rigid: AutoMovieCoreXpbdBody;
}
