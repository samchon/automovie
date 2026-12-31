import type { IDetailForm } from "./IDetailForm";

/** Names for visible bodies that are laid out in the sides of the plain cell they replace. */
export namespace ICellDress {
  export type IBody = ILofted | IStud;

  export type Axis = "x" | "y" | "z";

  /**
   * A place across the cell, from its middle: a share of that side, or such a share and a
   * distance in shares of the cell's shortest side.
   */
  export type Place = IDetailForm.Length<never> | readonly [
    side: IDetailForm.Length<never>,
    shortest: IDetailForm.Length<never>,
  ];

  /** From where to where along one axis. */
  export type Span = readonly [from: Place, to: Place];

  /** Sections that follow each other along one axis, and the pockets and passages cut into them. */
  export interface ILofted {
    readonly axis: Axis;

    /**
     * Sections from one end of the body to the other, all told in the same way. Two are joined
     * straight, and more by smooth sides.
     */
    readonly sections: readonly ISection[];

    /** Straight ones, each between its first and its last section, open where it meets a face. */
    readonly openings?: readonly (readonly ISection[] | IOpeningRow)[];
  }

  /** A row of cuts with the step in the same axes and units as the outline. */
  export interface IOpeningRow {
    readonly sections: readonly ISection[];
    readonly count: IDetailForm.Length<never>;
    readonly step: readonly [Place, Place];
  }

  /** The outline at one place along the axis. */
  export interface ISection {
    readonly station: Place;
    readonly outline: Outline;
  }

  /**
   * A rectangle, or corners round the outline. Places lie along Z and Y in a section across X,
   * along X and Z across Y, and along X and Y across Z.
   */
  export type Outline = IRectangle | readonly (readonly [Place, Place])[];

  export interface IRectangle {
    readonly first: Span;
    readonly second: Span;

    /** Radius of its corners in shares of the cell's shortest side. Sharp when absent. */
    readonly radius?: number;
  }

  /** A small turned fitting, such as a bolt, a cap or a fan's housing. */
  export interface IStud {
    /** Radius and height in shares of the cell's shortest side, from its foot. */
    readonly stud: readonly (readonly [radius: number, height: number])[];

    /** Where it points. */
    readonly toward: Axis | `-${Axis}`;

    /** Place of its foot along X, Y and Z. */
    readonly at: readonly [Place, Place, Place];
  }
}
