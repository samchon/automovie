import type { IAutoMovieGarmentWearer } from "../human/skin/IAutoMovieGarmentWearer";
import type { IAutoMovieGarmentDeclaration } from "./IAutoMovieGarmentDeclaration";
import type { IAutoMovieGarmentSupport } from "./IAutoMovieGarmentSupport";

/**
 * Stretch garments worn over each other on one skin that they follow in every
 * pose, with the skin they must cover. Lengths are in metres.
 *
 * @todo Waits for the engine to fit cloth to curves the wearer declares. Then
 *   layers of cloth on any declared surface replace this type.
 */
export interface IAutoMovieGarmentStretchSet {
  /** The garments, inner first. */
  readonly layers: readonly IAutoMovieGarmentStretchSet.ILayer[];

  /** What the set must cover in a pose before it may be shown. */
  readonly coverage: IAutoMovieGarmentStretchSet.ICoverage;
}
export namespace IAutoMovieGarmentStretchSet {
  /** One garment of the set. */
  export interface ILayer {
    /**
     * Name within the set.
     *
     * @minLength 1
     */
    readonly name: string;

    /** Opaque sRGB colour, such as `#124155`. */
    readonly color: string;

    readonly garment: IAutoMovieGarmentDeclaration;

    /** The cloth and where the garment is worn. */
    readonly support: Omit<IAutoMovieGarmentSupport, "wearer">;
  }

  /** The skin that opaque cloth must cover, and how far off it may lie. */
  export interface ICoverage {
    readonly regions: readonly IRegion[];

    /** Closed range of distances along the skin's outward normal. */
    readonly standoff: {
      /** @minimum 0 */
      readonly minimum: number;

      readonly maximum: number;
    };
  }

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
     * Where the way begins: the middle of these joints.
     *
     * @minItems 1
     */
    readonly from: readonly Joint[];

    /**
     * Where it ends: the middle of these joints.
     *
     * @minItems 1
     */
    readonly to: readonly Joint[];

    /** Where the plane stands, as a share of the way. A share below 0 or above 1 lies past an end. */
    readonly share: number;
  }

  /** A joint of the wearer. */
  export type Joint = keyof IAutoMovieGarmentWearer["joints"];
}
