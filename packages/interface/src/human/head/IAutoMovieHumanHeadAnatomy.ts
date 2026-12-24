import type { IAutoMovieHumanHeadIdentity } from "./IAutoMovieHumanHeadIdentity";

/** Partial anatomical head measures. */
export namespace IAutoMovieHumanHeadAnatomy {
  /** A record in which every measure, at any depth, may be omitted. */
  export type Partially<T> = {
    [K in keyof T]?: T[K] extends number ? T[K] : Partially<T[K]>;
  };

  /** A head input in which every measure may be omitted. */
  export type IInput = Partially<IAutoMovieHumanHeadIdentity>;
}
