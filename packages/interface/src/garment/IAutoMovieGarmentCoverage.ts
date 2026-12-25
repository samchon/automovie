/**
 * The skin that opaque cloth must cover before its wearer is shown, and how far
 * off it may lie. Lengths are in metres.
 */
export interface IAutoMovieGarmentCoverage {
  readonly regions: readonly IAutoMovieGarmentCoverage.IRegion[];

  /** Closed range of distances along the skin's outward normal. */
  readonly standoff: {
    /** @minimum 0 */
    readonly minimum: number;

    readonly maximum: number;
  };
}
export namespace IAutoMovieGarmentCoverage {
  /** The skin within any of the parts. */
  export interface IRegion {
    /** @minLength 1 */
    readonly name: string;

    /** Layers that may cover it, together. A layer that is not worn is passed over. */
    readonly by: readonly string[];

    /** @minItems 1 */
    readonly parts: readonly IPart[];
  }

  /** The skin within all of the bounds, on the neutral wearer. */
  export interface IPart {
    /** @minItems 1 */
    readonly bounds: readonly IBound[];
  }

  /**
   * One limit of a part: a plane across the straight way between two places. It
   * needs only joints that the wearer names, so a glove, a collar or the coat of
   * an animal is bounded as a shirt is.
   */
  export interface IBound {
    /** The side of the plane that belongs to the part, going from the first place to the second. */
    readonly type: "beyond" | "before";

    /**
     * Where the way begins: the middle of these joints of the wearer.
     *
     * @minItems 1
     */
    readonly from: readonly string[];

    /**
     * Where it ends: the middle of these joints of the wearer.
     *
     * @minItems 1
     */
    readonly to: readonly string[];

    /** Where the plane stands, as a share of the way. A share below 0 or above 1 lies past an end. */
    readonly share: number;
  }
}
