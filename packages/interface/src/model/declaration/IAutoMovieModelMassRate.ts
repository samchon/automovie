/** Mass measured per metre of a bar or per square metre of a sheet. */
export type IAutoMovieModelMassRate =
  | IAutoMovieModelMassRate.IMetre
  | IAutoMovieModelMassRate.ISquareMetre;
export namespace IAutoMovieModelMassRate {
  /** A mass measured along a bar, kilograms per metre. */
  export interface IMetre {
    /**
     * Kilograms per metre.
     *
     * @minimum 0
     */
    metre: number;

    /** The part's own axis the length lies along. */
    along: "x" | "y" | "z";
  }

  /** A mass measured over a sheet, kilograms per square metre. */
  export interface ISquareMetre {
    /**
     * Kilograms per square metre.
     *
     * @minimum 0
     */
    squareMetre: number;

    /**
     * The part's own axis the thickness lies along.
     *
     * The area is the sheet's outline seen along this axis, without its holes.
     * A thin or rounded rim therefore counts as fully as the middle. The part
     * must be one layer: a line along the axis passes through it at most once.
     */
    across: "x" | "y" | "z";
  }
}
