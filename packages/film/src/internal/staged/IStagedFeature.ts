import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** A place on a link of a compiled motion, by numbers. */
export interface IStagedFeature {
  /** Number of the body in the motion. */
  readonly body: number;

  /** Number of the link in the body's rig. */
  readonly link: number;

  /** The feature in the axes of the link, metres. */
  readonly local: IAutoMovieRigidTransform;
}
