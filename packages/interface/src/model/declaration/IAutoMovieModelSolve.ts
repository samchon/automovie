import type { IAutoMovieVector2 } from "../../geometry/primitive/IAutoMovieVector2";
import type { IAutoMovieModelDeclaration } from "./IAutoMovieModelDeclaration";

/**
 * The size at which a measure of a part has a stated value, for example the width of a
 * hull or a trunk whose length once round was taken with a tape.
 *
 * The size that carries this law is the open one. `measure` reads it by its own name, and
 * every other size that `measure` reads is known. The least size within the bracket at
 * which the measure has its value is taken. Two solutions closer together than a sixteenth
 * of the bracket may be passed over, so state a bracket that holds only the one meant.
 *
 * Where no size of the bracket gives the value to a billionth part of the greatest measure
 * met there, the size that comes nearest to it is taken, and a finding names the value
 * asked for and the one reached.
 */
export interface IAutoMovieModelSolve<Dimension extends string = string> {
  readonly type: "solve";

  /** What is measured: a formula, or the length once round an outline. */
  readonly measure:
    | IAutoMovieModelDeclaration.IExpression<Dimension>
    | IAutoMovieModelSolve.IOutline<Dimension>;

  /** What the measure shall be, in the unit of the measure. It cannot read the open size. */
  readonly value: IAutoMovieModelDeclaration.IExpression<Dimension>;

  /** Least size to look at. The minimum of the size's own limit when absent. */
  readonly minimum?: IAutoMovieModelDeclaration.IExpression<Dimension>;

  /** Greatest size to look at. The maximum of the size's own limit when absent. */
  readonly maximum?: IAutoMovieModelDeclaration.IExpression<Dimension>;
}
export namespace IAutoMovieModelSolve {
  /** The length once round a closed outline in a plane, metres. */
  export interface IOutline<Dimension extends string = string> {
    /**
     * Corners and arcs in order round the outline. A straight line joins each to the
     * next, and the last to the first. One whole ellipse is an outline by itself.
     */
    readonly outline: IAutoMovieModelDeclaration.IBind<
      readonly (IAutoMovieVector2 | IAutoMovieModelSolve.IArc)[],
      Dimension
    >;
  }

  /** A part of an ellipse, measured along its true curve. */
  export interface IArc {
    /** The ellipse's centre, metres. */
    center: IAutoMovieVector2;

    /** Semi-axes along X and Y, metres. A semi-axis of 0 gives a flat ellipse. */
    radii: IAutoMovieVector2;

    /**
     * First angle, degrees counterclockwise from `+X` on the circle the ellipse is
     * stretched from.
     */
    from: number;

    /** Last angle, degrees, at most a turn away; below `from` it runs clockwise. */
    to: number;
  }
}
