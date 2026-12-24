import type { IAutoMovieRigCoupling, IAutoMovieRigJoint, IAutoMovieRigidTransform } from "@automovie/interface";

/** The links of a model with the joints between them. */
export interface IModelTree {
  /** Id of the root. */
  readonly root: string;

  /**
   * Frame of each link in the model at rest, by its id. The root comes first and each
   * link after the one that carries it.
   */
  readonly frames: ReadonlyMap<string, IAutoMovieRigidTransform>;

  /** The joints in the order of the links that they move. */
  readonly joints: readonly IAutoMovieRigJoint[];

  /** What keeps the links between two joints as they stand. */
  readonly couplings: readonly IAutoMovieRigCoupling[];
}
