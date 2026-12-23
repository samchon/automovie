import type { IAutoMovieRigSurfaceLine } from "./IAutoMovieRigSurfaceLine";
import type { IAutoMovieRigSurfacePatch } from "./IAutoMovieRigSurfacePatch";
import type { IAutoMovieRigSurfacePoint } from "./IAutoMovieRigSurfacePoint";
import type { IAutoMovieRigSurfaceSolid } from "./IAutoMovieRigSurfaceSolid";

/** The surface of a site, in the site's frame. */
export type IAutoMovieRigSurface =
  | IAutoMovieRigSurfacePoint
  | IAutoMovieRigSurfaceLine
  | IAutoMovieRigSurfacePatch
  | IAutoMovieRigSurfaceSolid;
