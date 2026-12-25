import type {
  IAutoMovieRigSite,
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** One side of a contact in the world. */
export interface ISitePlace {
  /** The site's frame, or the frame that meets where no site is named. */
  readonly at: IAutoMovieRigidTransform;

  /** The site, or `null` for a bare frame, which meets at its origin alone. */
  readonly site: IAutoMovieRigSite | null;

  /** The solid whose whole surface the site is, with the frame of its link, or `null`. */
  readonly solid: ISitePlace.ISolid | null;
}
export namespace ISitePlace {
  /** A solid in its link. */
  export interface ISolid {
    /** The solid. */
    readonly shape: IAutoMovieRigSolid;

    /** The frame of its link in the world. A ground is stated in the world itself. */
    readonly at: IAutoMovieRigidTransform;
  }
}
