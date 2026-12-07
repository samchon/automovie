import type { AutoMovieEnginePhysicalStanceSwing } from "../../physics/AutoMovieEnginePhysicalStanceSwing";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";

/**
 * One support limb with its endpoint's native segment.
 */
export interface IPhysicalBalanceSwingImplementationSwingLimb {
  read: ReturnType<typeof AutoMovieEnginePhysicalStanceSwing.prepareSwingLeg>;
  rigid: AutoMovieEngineXpbdBody;
}
