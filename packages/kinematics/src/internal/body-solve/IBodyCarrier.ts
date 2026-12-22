import type { AutoMovieGeometryBodySolveOperations as Solve } from "@automovie/geometry";
import type { AutoMovieHumanoidBone, IAutoMovieRigidTransform } from "@automovie/interface";

import type { IBodyFreedom } from "./IBodyFreedom";

/** The bone that carries a hold through a solve, at one instant. */
export interface IBodyCarrier {
  readonly actor: number;
  /** The number of variables of its body. */
  readonly count: number;
  readonly pose: Solve.IArticulatedPose;
  readonly bone: AutoMovieHumanoidBone;
  /** The bone's world frame in the reference, where the place of the hold was found. */
  readonly reference: IAutoMovieRigidTransform;
  /** What the bone's own hold on the thing between them leaves free. */
  readonly grip: readonly IBodyFreedom[];
}
