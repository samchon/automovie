import type {
  AutoMovieVector3Tuple,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

/** Read one source position, keeping the original jet failures. */
export function solidMeshTessellatePoint(
  surface: IAutoMovieSolidSurface,
  u: number,
  v: number,
): AutoMovieVector3Tuple {
  return surface.jet(u, v).p;
}
