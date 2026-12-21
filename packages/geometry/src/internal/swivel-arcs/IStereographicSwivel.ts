import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IStereographicSwivelForward } from "./IStereographicSwivelForward";
import type { IStereographicSwivelJacobian } from "./IStereographicSwivelJacobian";

/**
 * Prepared stereographic 7-DOF shoulder-elbow-wrist swivel parameterization
 * with a single excluded pole direction `R` and orthogonal reference tangent `V`.
 */
export interface IStereographicSwivel {
  /** Unit singularity direction excluded from the reachable workspace. */
  readonly R: IAutoMovieVector3;

  /** Unit reference tangent direction orthogonal to `R`. */
  readonly V: IAutoMovieVector3;

  /** Compute the swivel angle and orthonormal swivel basis from joint positions. */
  forward(
    shoulder: IAutoMovieVector3,
    elbow: IAutoMovieVector3,
    wrist: IAutoMovieVector3,
  ): IStereographicSwivelForward | null;

  /** Compute the unit elbow pole direction at swivel angle `psiRadians`. */
  poleAt(
    shoulder: IAutoMovieVector3,
    wrist: IAutoMovieVector3,
    psiRadians: number,
  ): IAutoMovieVector3 | null;

  /** Compute closed-form swivel partial derivatives with respect to elbow and wrist. */
  jacobian(
    shoulder: IAutoMovieVector3,
    elbow: IAutoMovieVector3,
    wrist: IAutoMovieVector3,
  ): IStereographicSwivelJacobian | null;
}
