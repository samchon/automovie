import type { IAutoMovieTransform } from "@automovie/interface";

/** One limb of a growth, in the growth's own unit. */
export interface IGrownLimb {
  /** Its address: the names and places of all that bear it. */
  readonly id: string;

  /** Its kind. */
  readonly limb: string;

  /** How many limbs bear it, one after another. */
  readonly depth: number;

  /** Index of the limb that bears it, which stands before it; -1 at the origin. */
  readonly parent: number;

  /** Where it stands on that limb, in sections from its base. */
  readonly at: number;

  /** Sixteen hexadecimal digits that its own draws come from. */
  readonly key: string;

  /** The start of every section, then the end of the last. */
  readonly rows: readonly IGrownLimb.IRow[];

  /** Its length along the centre line. */
  readonly length: number;

  /** Whether the form that the growth is trimmed to ends it. */
  readonly cut: boolean;
}
export namespace IGrownLimb {
  /** A place on the centre line, turned along it, with the limb's radius there. */
  export interface IRow extends IAutoMovieTransform {
    readonly radius: number;
  }
}
