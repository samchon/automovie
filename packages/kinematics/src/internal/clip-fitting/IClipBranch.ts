/** The best way that leads to one solution of a joint at one second, or the compared pose. */
export interface IClipBranch extends IClipBranch.IScore {
  /** Number of the solution among those of its second. */
  solution: number;

  /** Degrees of the coordinates. */
  readonly angles: number[];

  /** Degrees of the solution before full turns were added. */
  base: readonly number[];

  /** Full turns between `base` and `angles` where a coordinate goes to its nearest copy, 0 elsewhere. */
  readonly turns: number[];

  /** The choice at the second before, until that one is published. */
  before: IClipBranch | null;

  /** Number of branches of the next second that come from this one. */
  heirs: number;
}
export namespace IClipBranch {
  /** The sums of a sequence, in decreasing priority. */
  export interface IScore {
    /** Coordinates that step by more than 90 degrees. */
    jumps: number;

    /** Degrees outside the ranges. */
    outside: number;

    /** Degrees of the whole change. */
    change: number;
  }

  /** How a coordinate takes up full turns. */
  export interface IAxis {
    readonly least: number;
    readonly most: number;

    /**
     * `none` keeps the angle, `nearest` takes the copy that is nearest to the angle before inside the one
     * limit that there is, and `listed` tries the copies between two limits.
     */
    readonly winding: "none" | "nearest" | "listed";
  }
}
