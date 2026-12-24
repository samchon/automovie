import type { IAutoMovieVector2 } from "@automovie/interface";

/** An edge of an opening as strings meet it. */
export interface INetRing {
  readonly points: readonly IAutoMovieVector2[];

  /** Least and greatest `normal . p` on the ring. */
  readonly span: (normal: IAutoMovieVector2) => readonly [number, number];

  /** Where the line `normal . p = at` meets the ring, an even number of places. */
  readonly cut: (normal: IAutoMovieVector2, at: number) => IAutoMovieVector2[];
}
