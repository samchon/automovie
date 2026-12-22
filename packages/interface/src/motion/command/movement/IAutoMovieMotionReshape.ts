import type { IAutoMovieCompilerReference } from "../../../compiler";

/**
 * A thing worked from the shape it has into the shape of another declaration:
 * clay drawn up from a mound into a pot, dough rolled flat, a balloon blown up.
 *
 * Every declared shape is the same thing at a later stage. It has the same parts
 * and sites under the same ids, the same number of vertices on each part and the
 * same mass, and differs only in its dimensions. Its surface and its sites pass
 * from one shape to the next together, so a hand laid on a site is carried along
 * by the wall it forms.
 *
 * @example
 *   // The wall is drawn up in four seconds, then opened at the belly.
 *   const reshapes: IAutoMovieMotionReshape[] = [
 *     { model: cylinder, start: 2, end: 6 },
 *     { model: vase, start: 7, end: 10 },
 *   ];
 */
export interface IAutoMovieMotionReshape {
  /** The shape it has at `end`. */
  readonly model: IAutoMovieCompilerReference<"model">;

  /** The film second the shape starts to change. */
  readonly start: number;

  /** The film second it has the new shape, after `start`. It keeps it afterwards. */
  readonly end: number;
}
