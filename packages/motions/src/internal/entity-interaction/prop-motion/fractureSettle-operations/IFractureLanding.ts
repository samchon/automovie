import { AutoMovieEngineConvexFracture } from "@automovie/engine";

/** One piece's first contact second and held reference height. */
export interface IFractureLanding {
  readonly shard: AutoMovieEngineConvexFracture.IShard;
  readonly time: number;
  readonly height: number;
}
