import type { IAutoMovieTransform } from "@automovie/interface";

/** Limbs that copies may stand on, in wood-local metres, before an instance or connection places the wood. */
export interface IGrowthTwigs {
  readonly branches: readonly IGrowthTwigs.IBranch[];

  /** Metres of height for one unit of the growth. */
  readonly scale: number;
}
export namespace IGrowthTwigs {
  /** One limb. */
  export interface IBranch {
    /** Its kind. */
    readonly limb: string;

    /** Whether it bears no other limb. */
    readonly last: boolean;

    /** The start of every section, then the end of the last. */
    readonly stations: readonly IAutoMovieTransform[];
  }
}
