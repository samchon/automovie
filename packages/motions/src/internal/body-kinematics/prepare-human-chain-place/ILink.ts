import type { AutoMovieCoreKinematics } from "@automovie/core";

/**
 * A link of the chain: its bone's index, its clinical axes and its rest frame.
 */
export interface ILink {
  index: number;
  compose: ReturnType<typeof AutoMovieCoreKinematics.prepareJointToQuaternion>;
}
