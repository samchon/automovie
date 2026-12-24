import type { IAutoMovieStagingOpponentLimit } from "@automovie/interface";

/** The room that the limits of the rigs leave around one pose. The pose itself always lies in it. */
export interface IPoseBox {
  /** Least change of each unknown, at most 0, radians or metres. */
  readonly least: Float64Array;

  /** Greatest change of each unknown, at least 0. */
  readonly most: Float64Array;

  /** The limit behind each least and then each greatest change, or `null` for none. */
  readonly limits: readonly (IAutoMovieStagingOpponentLimit | null)[];

  /** Limits that join several unknowns. */
  readonly lines: readonly IPoseBox.ILine[];
}
export namespace IPoseBox {
  /** `sum(factor * change) <= room`. */
  export interface ILine {
    /** The unknowns with their factors. */
    readonly terms: readonly (readonly [unknown: number, factor: number])[];

    /** At least 0. */
    readonly room: number;

    /** The limit. */
    readonly limit: IAutoMovieStagingOpponentLimit;
  }
}
