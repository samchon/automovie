import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** A frame that is rigid in one link or in the world. */
export interface IHeldFrame {
  /** Number of the body, -1 for the world. */
  readonly body: number;

  /** Number of the link, -1 for the world. */
  readonly link: number;

  /** Number of the site that it is placed from, -1 when there is none. */
  readonly site: number;

  /** That site in the link, or the frame itself where there is none. */
  readonly place: IAutoMovieRigidTransform;

  /** The frame in the link. */
  readonly at: IAutoMovieRigidTransform;
}
