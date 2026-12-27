import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedFrame,
} from "@automovie/interface";

/** A frame with its wanted place in another one. */
export interface IAskedPlace {
  /** The frame in whose axes the place counts. */
  readonly a: IAutoMovieResolvedFrame;

  /** The frame that shall be there. */
  readonly b: IAutoMovieResolvedFrame;

  /** The directions that count, among the rows of the wish. */
  readonly parts: readonly ("x" | "y" | "z")[];

  /** How far the surface that `y` counts from may lie from the origin of `b`, metres, or `null` where `y` is that of the origin. */
  readonly extent: number | null;

  /** The attitude of `b` in `a` where the rows of the turn are 0, or `null` where they tell none. */
  readonly turned: IAutoMovieQuaternion | null;
}
