import type { AutoMovieEngineKinematics } from "@automovie/engine";

/** Independent clinical axes with limits in the descent's radian coordinates. */
export interface ILeggedJointBox {
  read: ReturnType<typeof AutoMovieEngineKinematics.prepareDecomposeJointRotation>;
  compose: ReturnType<typeof AutoMovieEngineKinematics.prepareJointToQuaternion>;
  bounds: readonly (readonly [number, number])[];
}
