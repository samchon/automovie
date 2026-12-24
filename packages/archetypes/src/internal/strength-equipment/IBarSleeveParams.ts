/** The two sleeves of a bar and what is loaded on them. Lengths are in metres. */
export interface IBarSleeveParams {
  /** Between the inner faces of the two collars. */
  between: number;

  /** Width of a collar, which the first plate stands against. */
  collar: number;

  /** Length of a sleeve beyond its collar. */
  loadable: number;

  /** Diameter of a sleeve. */
  sleeve: number;

  /** The discs on each sleeve; loose plates of their own when absent. */
  discs?: IBarSleeveParams.IDiscs;
}

export namespace IBarSleeveParams {
  /** One stack of discs, the same on both sides. */
  export interface IDiscs {
    /** The stack on one side, kilograms. */
    load: number;

    /** Thickness of the whole stack. */
    stack: number;

    /** Diameter of the largest disc. */
    disc: number;
  }
}
