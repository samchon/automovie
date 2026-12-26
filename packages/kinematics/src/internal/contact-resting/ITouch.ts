import type { IAutoMovieResolvedFrameFixed } from "@automovie/interface";

/** A touch of two bodies that no statement foresaw, in the numbers of a staging. */
export interface ITouch {
  /** Number of the statement that says what both do as they touch. */
  readonly meeting: number;

  /** Number of the relation that holds both together from then on, or -1 when nothing does. */
  readonly relation: number;

  /** Number of the goal that keeps both solid sides apart from then on. Absent when nothing does. */
  readonly outside?: number;

  /** The second at which it was found. That of a relation is the second of its begin. */
  readonly second: number;

  /** The point of the touch on the first side of the statement, with +Y from that side to the other one. */
  readonly a: IAutoMovieResolvedFrameFixed;

  /** The same frame of the world as the link of the other side carries it. */
  readonly b: IAutoMovieResolvedFrameFixed;
}
