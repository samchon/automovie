import type { IAutoMoviePartLeaf, IAutoMoviePartPort } from "@automovie/interface";

export interface IStorageSolid {
  readonly leaf: IAutoMoviePartLeaf;
  readonly frame: IAutoMoviePartPort["frame"];
}
