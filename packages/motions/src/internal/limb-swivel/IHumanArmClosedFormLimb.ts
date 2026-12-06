import type {
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type { IAutoMovieHingedChainGeometry } from "@automovie/interface";

/**
 * What a two-bone limb's closed-form placement fixes once: the chain's own
 * geometry, its root joint's range and its hinge's.
 */
export interface IHumanArmClosedFormLimb {
  /** Bone-local offsets, the mid rest and the hinge. */
  chain: AutoMovieEngineHingedArmSwivel.IChain;

  /** The root joint (the shoulder), whose range admits the swivels. */
  root: AutoMovieEngineKinematics.ISwivelJoint;

  /** The hinge's limits, radians; omitted, the geometry alone bounds it. */
  hinge?: IAutoMovieHingedChainGeometry.IRange | undefined;
}
