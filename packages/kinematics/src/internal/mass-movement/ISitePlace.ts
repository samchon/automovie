import type {
  IAutoMovieRigidTransform,
  IAutoMovieRigSite,
} from "@automovie/interface";

/** One side of a contact in the world. */
export interface ISitePlace {
  /** The site's frame, or the frame that meets where no site is named. */
  readonly at: IAutoMovieRigidTransform;

  /** The site, or `null` for a bare frame, which meets at its origin alone. */
  readonly site: IAutoMovieRigSite | null;
}
