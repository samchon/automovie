import type {
  AutoMovieBuiltPlacementBasis,
  IAutoMoviePropSupportFace,
} from "@automovie/interface";

/*
 * A resolved support: the face it bears on and how that face was derived.
 */
export interface IResolvedSupport {
  /*
   * Polygon and height rule sampled by the gap query.
   */
  face: IAutoMoviePropSupportFace;

  /*
   * Provenance of the support's measured proxy.
   */
  basis: AutoMovieBuiltPlacementBasis;
}
