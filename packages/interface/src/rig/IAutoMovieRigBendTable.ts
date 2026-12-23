import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/** The turn is given at measured places of the site and blended between them. */
export interface IAutoMovieRigBendTable {
  /** The variant. */
  readonly type: "table";

  /** The joint that shows the turn. */
  readonly joint: string;

  /**
   * Measured rows. Between them the direction follows the nearest places.
   *
   * @minItems 1
   */
  readonly rows: readonly IAutoMovieRigBendTable.IRow[];
}
export namespace IAutoMovieRigBendTable {
  /** One measured place. */
  export interface IRow {
    /** Place of the site in the frame of the chain's first link, metres. */
    readonly place: IAutoMovieVector3;

    /** Unit direction of the joint there, in the same frame. */
    readonly direction: IAutoMovieVector3;
  }
}
