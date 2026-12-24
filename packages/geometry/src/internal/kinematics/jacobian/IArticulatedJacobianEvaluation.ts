import type {
  AutoMovieHumanoidBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IArticulatedJacobianMassSegment } from "./IArticulatedJacobianMassSegment";
import type { IArticulatedJacobianScrew } from "./IArticulatedJacobianScrew";

/** One posed evaluation context shared across all Jacobian row fillers. */
export interface IArticulatedJacobianEvaluation {
  readonly screws: readonly IArticulatedJacobianScrew[];

  /**
   * Fill 3 position Jacobian rows (`dx, dy, dz` per variable) at `rowOffset`
   * for `worldPoint` carried by `bone` (`null` for prop-carried points).
   */
  pointRows(
    bone: AutoMovieHumanoidBone | null,
    worldPoint: IAutoMovieVector3,
    outRows: number[][],
    rowOffset: number,
    scaleFactor?: number,
  ): void;

  /**
   * Fill 3 direction Jacobian rows (`d(scale * dir)`) at `rowOffset` for unit
   * direction `worldDir` carried by `bone` (`null` for prop-carried directions).
   */
  directionRows(
    bone: AutoMovieHumanoidBone | null,
    worldDir: IAutoMovieVector3,
    scaleFactor: number,
    outRows: number[][],
    rowOffset: number,
  ): void;

  /**
   * Fill 3 centre-of-mass Jacobian rows (`dc_x, dc_y, dc_z` per variable) at
   * `rowOffset` via exact Pinocchio subtree mass accumulation.
   */
  comRows(
    segments: readonly IArticulatedJacobianMassSegment[],
    outRows: number[][],
    rowOffset: number,
  ): void;
}
