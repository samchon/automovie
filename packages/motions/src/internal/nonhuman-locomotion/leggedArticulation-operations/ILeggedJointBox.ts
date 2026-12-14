import type { AutoMovieCoreKinematics } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** Independent clinical axes with limits in the descent's radian coordinates. */
export interface ILeggedJointBox {
  readonly read: ReturnType<typeof AutoMovieCoreKinematics.prepareDecomposeJointRotation>;
  readonly compose: ReturnType<typeof AutoMovieCoreKinematics.prepareJointToQuaternion>;
  readonly bounds: readonly [readonly [number, number], readonly [number, number], readonly [number, number]];
  readonly vars: readonly [number, number, number];
  readonly fixed: readonly [number, number, number];
  readonly order: 0 | 1 | 2;
  readonly axis1: IAutoMovieVector3;
  readonly axis2: IAutoMovieVector3;
  readonly axis3: IAutoMovieVector3;
  readonly clinOfSlot: readonly [0 | 1 | 2, 0 | 1 | 2, 0 | 1 | 2];
}
