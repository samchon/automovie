import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * One link prepared once: its rest, its swing reach in degrees, its hinge axis
 * where it is a hinge, and its readers by articulation.
 */
export interface ILink {
  rest: IAutoMovieRigidTransform;
  reach: number;
  hinge: IAutoMovieVector3 | null;

  /** An articulation projected onto the link's limit. */
  project: (q: IAutoMovieQuaternion) => IAutoMovieQuaternion;

  /** The link's frame from its parent's and its articulation. */
  child: (
    parent: IAutoMovieRigidTransform,
    rotation: IAutoMovieQuaternion,
  ) => IAutoMovieRigidTransform;

  /** Its articulation after a world rotation about its own origin. */
  spun: (
    parent: IAutoMovieRigidTransform,
    rotation: IAutoMovieQuaternion,
    world: IAutoMovieQuaternion,
  ) => IAutoMovieQuaternion;
}
