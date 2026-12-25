import type {
  IAutoMovieRigSurfaceLine,
  IAutoMovieRigSurfacePatch,
  IAutoMovieRigSurfacePoint,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** The surface at which a site touches. */
export interface ISiteSurface {
  /** Its point, line or outline, in `frame` with `+Y` outward. */
  readonly surface:
    | IAutoMovieRigSurfacePoint
    | IAutoMovieRigSurfaceLine
    | IAutoMovieRigSurfacePatch;

  /** Where it lies in the frame of the site. */
  readonly frame: IAutoMovieRigidTransform;
}
