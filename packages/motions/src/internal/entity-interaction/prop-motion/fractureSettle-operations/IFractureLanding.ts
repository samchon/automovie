import { AutoMovieCoreConvexFracture } from "@automovie/core";

/** One piece's first contact second and held reference height. */
export interface IFractureLanding {
  readonly shard: AutoMovieCoreConvexFracture.IShard;
  readonly time: number;
  readonly height: number;
}
