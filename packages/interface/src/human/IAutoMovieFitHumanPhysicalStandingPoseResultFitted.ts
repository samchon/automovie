import type { IAutoMovieRigidTransform } from "../geometry/IAutoMovieRigidTransform";

/** The success variant of `IResult`. */
export interface IAutoMovieFitHumanPhysicalStandingPoseResultFitted {
  /** The foot geometry and whole-body native constraints were verified. */
  success: true;

  /** Owned native motor goals for every segment, world metres. */
  targets: Record<string, IAutoMovieRigidTransform>;

  /** Geometric fit residual in metres. */
  residual: number;
}
