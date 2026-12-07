import type { IAutoMovieVector3 } from "@automovie/interface";

/** Seam targets in world metres and their prepared transport in metres per second. */
export interface ICuffHandoff {
  readonly step: number;
  readonly targets: ReadonlyMap<number, IAutoMovieVector3>;
  readonly velocity: IAutoMovieVector3 | undefined;
}
