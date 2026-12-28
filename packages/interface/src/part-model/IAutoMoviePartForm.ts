import type { IAutoMoviePartFrame } from "./IAutoMoviePartFrame";
import type { IAutoMoviePartLeaf } from "./IAutoMoviePartLeaf";

/**
 * Shapes between which a leaf changes: a sack that sags, a broom that splays, a roll that gets
 * thinner, clay under a hand.
 *
 * Between two rows each point of the surface goes straight, and beyond the outer ones the leaf
 * keeps their shape. Only the drawing and the sites change. The mass, the solid and the ports
 * stay those of the leaf's own shape.
 */
export interface IAutoMoviePartForm {
  /**
   * Public name of the control that says how far, a number without a unit. It ranges from the
   * first row to the last one and rests at the row without a shape. An assembly forwards it
   * as any control of a child, and a coupling can make it follow a joint or a channel.
   */
  readonly control: string;

  /**
   * The shapes by the value of the control. Exactly one row states no `shape` and stands for
   * the leaf's own.
   *
   * @minItems 2
   */
  readonly rows: readonly IAutoMoviePartForm.IRow[];
}

export namespace IAutoMoviePartForm {
  /** The leaf at one value. */
  export interface IRow {
    /** Value of the control, strictly rising from row to row. */
    readonly at: number;

    /**
     * The shape, of the leaf's own type and with the same number of points, sections and
     * sides, in the leaf's own frame. Absent, the leaf's own shape.
     */
    readonly shape?: IAutoMoviePartLeaf.Shape;

    /**
     * Places of the leaf's sites at this value, by their names, in the leaf's own frame. They
     * go straight from row to row and keep their direction. A site that a row leaves out lies
     * there where the leaf states it.
     */
    readonly sites?: Readonly<Record<string, IAutoMoviePartFrame["xyz"]>>;
  }
}
