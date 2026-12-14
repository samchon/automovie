import type {
  IAutoMoviePlanarPoint,
  IAutoMovieSubjectBox,
} from "@automovie/interface";

/*
 * One measured staged piece: its node, world box, plan hull and height range.
 */
export interface IPiece {
  /*
   * The staged node.
   */
  node: string;

  /*
   * The world-axis-aligned box of its rest extent under its staged transform.
   */
  box: IAutoMovieSubjectBox;

  /*
   * Counter-clockwise convex hull of its eight world corners in plan, with
   * planar `y` holding world Z.
   */
  hull: IAutoMoviePlanarPoint[];

  /*
   * Lowest and highest world height of its corners, metres.
   */
  low: number;
  high: number;
}
