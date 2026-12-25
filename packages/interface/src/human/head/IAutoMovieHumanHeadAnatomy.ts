import type { IAutoMovieHumanHeadIdentity } from "./IAutoMovieHumanHeadIdentity";

/** Partial anatomical head measures. */
export namespace IAutoMovieHumanHeadAnatomy {
  /** A record in which every measure, at any depth, may be omitted. A list or a named collection stays whole. */
  export type Partially<T> = {
    [K in keyof T]?: NonNullable<T[K]> extends number | string | readonly unknown[]
      ? T[K]
      : string extends keyof NonNullable<T[K]>
        ? T[K]
        : Partially<T[K]>;
  };

  /** A head input in which every measure may be omitted. */
  export type IInput = Partially<IAutoMovieHumanHeadIdentity>;
}
