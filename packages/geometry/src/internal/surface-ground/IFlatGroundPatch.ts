import type {
  IAutoMovieRigSurface,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** Frame and 2D patch outline of a flat (constant or planar-sloped) ground surface. */
export interface IFlatGroundPatch {
  /** Frame centered at the midpoint of the ground's boundary with `+Y` along the plane normal. */
  readonly frame: IAutoMovieRigidTransform;

  /** Boundary outline projected into `frame`'s horizontal (`XZ`) plane. */
  readonly surface: Extract<IAutoMovieRigSurface, { readonly type: "patch" }>;
}
