import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IWrapSection {
  readonly plane: IAutoMovieTransform;
  readonly ring: readonly IAutoMovieVector3[];
  readonly normals: readonly IAutoMovieVector3[];
  readonly center: IAutoMovieVector3;
  readonly slab: readonly IAutoMovieVector3[];
  /** A direction laid into the plane, `null` where it has no share in it. */
  readonly direction: (axis: IAutoMovieVector3) => IAutoMovieVector3 | null;
  readonly project: (point: IAutoMovieVector3) => IAutoMovieVector3;
}
