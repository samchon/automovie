import type { IAutoMoviePartFrame } from "./IAutoMoviePartFrame";
import type { IAutoMoviePartLeaf } from "./IAutoMoviePartLeaf";

/**
 * Shapes between which a leaf changes as one dimensionless control varies.
 *
 * Between two rows each point of the surface interpolates linearly, and beyond
 * the outer rows the leaf holds their shape. Without {@link follows}, only the
 * drawing and sites change while mass, solid and ports stay at rest. With
 * {@link follows}, the solid, ports and mass follow the control at every instant.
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

  /**
   * When present, the physical solid, ports and mass follow {@link control}
   * across {@link rows} instead of staying at rest. Absent leaves mass, solid
   * and ports at rest.
   */
  readonly follows?: IAutoMoviePartForm.IFollows;
}

export namespace IAutoMoviePartForm {
  /** Statement that physical solid, ports and mass follow a changing form. */
  export interface IFollows {
    /** Physical collision solid follows the interpolated form at every instant. */
    readonly solid: true;

    /** Ports and joined child parts move with the interpolated form at every instant. */
    readonly ports: true;

    /**
     * Mass rule while the solid changes: `"kept"` preserves total rest mass
     * across all control values; `"volume"` scales mass in proportion to the
     * solid's volume at the evaluated control value.
     */
    readonly mass: "kept" | "volume";
  }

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

    /**
     * Places of the leaf's ports at this value, by their names, in the leaf's own frame,
     * used when {@link IAutoMoviePartForm.follows} is present. A port that a row leaves out
     * stays where the leaf states it.
     */
    readonly ports?: Readonly<Record<string, IAutoMoviePartFrame["xyz"]>>;
  }
}
