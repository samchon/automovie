import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";

/** A frame that is rigid in a link or in the world. */
export interface IAutoMovieResolvedFrameFixed {
  /** The variant. */
  readonly type: "fixed";

  /** Number of the body, -1 for the world. */
  readonly body: number;

  /** Number of the link, -1 for the world. */
  readonly link: number;

  /** Number of the site it came from, -1 when it is none. */
  readonly site: number;

  /** The frame in the link or in the world. */
  readonly transform: IAutoMovieRigidTransform;
}
