import type { AutoMovieEngineKinematics } from "@automovie/engine";

/**
 * A link of the chain: its bone's index, its clinical axes and its rest frame.
 */
export interface ILink {
  index: number;
  compose: ReturnType<typeof AutoMovieEngineKinematics.prepareJointToQuaternion>;
}
