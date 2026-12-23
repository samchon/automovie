import type { IAutoMovieRigFactor } from "./IAutoMovieRigFactor";

/** A measured cost that is no square. */
export interface IAutoMovieRigComfortRows {
  /** The variant. */
  readonly type: "rows";

  /**
   * The cost over the coordinate's value, linear between rows and constant
   * beyond them. 0 is wholly comfortable.
   *
   * @minItems 1
   */
  readonly rows: readonly IAutoMovieRigFactor[];
}
