import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The mass of one link, as it enters force and moment. */
export interface IMassPart {
  /** Number of the body. */
  readonly body: number;

  /** Number of the link. */
  readonly link: number;

  /** Kilograms. */
  readonly mass: number;

  /** Its centre of mass and its principal axes in the link. */
  readonly at: IAutoMovieRigidTransform;

  /** Sum of the mass times the squared distance along each principal axis, kg m squared. */
  readonly spread: IAutoMovieVector3;
}
