import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";

/** A frame that follows the points of a loose part. */
export interface IAutoMovieResolvedFrameLoose {
  /** The variant. */
  readonly type: "loose";

  /** Number of the body. */
  readonly body: number;

  /** Number of the site. */
  readonly site: number;

  /** The frame in the site. */
  readonly transform: IAutoMovieRigidTransform;
}
