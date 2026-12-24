import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";

/** A site fixed to a link. */
export interface IAutoMovieRigSiteOnLink {
  /** The variant. */
  readonly type: "link";

  /** The link. */
  readonly id: string;

  /** The site's frame in the link. */
  readonly frame: IAutoMovieRigidTransform;
}
