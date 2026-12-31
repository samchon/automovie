import type { IAutoMoviePartLeaf, IAutoMoviePartPort } from "@automovie/interface";

export interface IStorageSite {
  readonly site: NonNullable<IAutoMoviePartLeaf["sites"]>[string];
  readonly frame: IAutoMoviePartPort["frame"];
}
