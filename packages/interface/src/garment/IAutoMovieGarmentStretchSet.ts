import type { IAutoMovieGarmentDeclaration } from "./IAutoMovieGarmentDeclaration";
import type { IAutoMovieGarmentSupport } from "./IAutoMovieGarmentSupport";

/**
 * Stretch garments worn over each other on one skin that they follow in every
 * pose, with the skin they must cover. Lengths are in metres.
 *
 * @todo Waits for the engine to fit cloth to curves the wearer declares and to
 *   release a body from any attachment. Then those curves, contact sites and
 *   attachments replace this type.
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
    readonly frame: IFrame;

    /** @minItems 1 */
    readonly bounds: readonly Bound[];
  }

  /** Where a part's sideways distances are measured. */
  export interface IFrame {
    /** Joints whose horizontal direction is sideways. */
    readonly axis: "hips" | "shoulders";

    /** Joints whose half horizontal distance is a width of 1. */
    readonly unit: "hips" | "shoulders";

    /**
     * The middle: upright through the middle of the hip joints, or the line from
     * there through the middle of the shoulder joints.
     */
    readonly midline: "hips" | "torso";
  }

  /** One limit of a part. */
  export type Bound =
    | { readonly type: "above" | "below"; readonly height: Height }
    | { readonly type: "within"; readonly width: number };

  /**
   * A level above the middle of the hip joints, as a share of the height from
   * there up to the shoulder joints or down to the knees.
   */
  export type Height = { readonly torso: number } | { readonly leg: number };
}
