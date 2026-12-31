import type { IAutoMovieModelDeclaration, IAutoMovieModelElement } from "@automovie/interface";

/** What a wall's run of bays states. */
export interface IBaysRow {
  /** The run's name; its posts are `<id>-post-N` and its windows `<id>-window-N`. */
  id: string;

  /** Lower corner across and above the centre line, in metres. */
  x: IAutoMovieModelDeclaration.IExpression<never>;
  y: IAutoMovieModelDeclaration.IExpression<never>;

  /** Thickness, height and full run of the glazed wall, centred along Z. */
  width: number;
  height: IAutoMovieModelDeclaration.IExpression<never>;
  length: IAutoMovieModelDeclaration.IExpression<never>;

  /** Doorway edges in the vehicle's longitudinal coordinates. */
  exclude?: readonly (readonly [
    IAutoMovieModelDeclaration.IExpression<never>,
    IAutoMovieModelDeclaration.IExpression<never>,
  ])[];

  /** The longest step from one post to the next, metres. */
  most: number;

  /** A post's size along the run, metres. */
  post: number;

  /** Look of the posts. */
  frame: Omit<IAutoMovieModelElement, "id" | "shape">;

  /** Look of the windows. */
  glass: Omit<IAutoMovieModelElement, "id" | "shape">;
}
