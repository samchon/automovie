import type { IAutoMovieVector3 } from "@automovie/interface";

/** Bounding sphere of a skinned mesh's rest vertex positions. */
export interface ISkinRestSphere {
  readonly center: IAutoMovieVector3;
  readonly radius: number;
}
