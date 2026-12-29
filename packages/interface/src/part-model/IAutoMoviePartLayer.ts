import type { IAutoMovieColor } from "../color/IAutoMovieColor";
import type { IAutoMovieModelDeclaration } from "../model/declaration/IAutoMovieModelDeclaration";
import type { IAutoMovieModelElement } from "../model/declaration/IAutoMovieModelElement";

/**
 * One ordered surface layer on a part or a zone of named faces, ordered from the inside
 * outward (#8822).
 *
 * A `"coat"` has zero thickness and affects visual appearance only (colour, roughness,
 * image chart and metric scale). A `"cover"` has positive thickness in metres and a
 * physical substance that grows outer geometry, clearance, contact surface and annular mass.
 * Colliding `order` values on the same target or unknown face names are reported as findings.
 */
export type IAutoMoviePartLayer =
  | IAutoMoviePartLayer.ICoat
  | IAutoMoviePartLayer.ICover;

export namespace IAutoMoviePartLayer {
  /** Metric image projection attached to a coat or cover on a part or named face zone. */
  export interface IImage {
    /** Image asset identifier resolved by the model or production texture store. */
    readonly id: string;

    /**
     * Surface chart projecting model metres into texture coordinates:
     * - `"planar"` projects onto orthonormal local face axes.
     * - `"cylinder"` unwraps `(R * deltaTheta, y - y0)` from `+X` toward `+Z` with seam duplication.
     */
    readonly chart: "planar" | "cylinder";

    /**
     * Physical size of one texture repeat in metres: a uniform scalar or `[uMeters, vMeters]`.
     *
     * @exclusiveMinimum 0
     */
    readonly scaleMeters: number | readonly [number, number];

    /** Optional `[uMeters, vMeters]` origin offset in metres. Absent starts at `[0, 0]`. */
    readonly offsetMeters?: readonly [number, number];

    /** Optional chart rotation in degrees. Absent is `0`. */
    readonly rotationDeg?: number;

    /**
     * Optional clipped band `[minMeters, maxMeters]` along the chart's secondary axis
     * (such as height on a printed mug band). Coverage outside the band is clipped cleanly.
     */
    readonly band?: readonly [number, number];
  }

  /** Shared target and inside-out ordering fields of a part layer. */
  export interface ICommon {
    /**
     * Inside-out layer order index; two layers on the same target with equal `order`
     * produce a conflict finding at their authored paths.
     *
     * @minimum 0
     */
    readonly order: number;

    /**
     * Optional named faces or zones on the part to which this layer applies.
     * Absent applies to the whole part; an unknown face name produces a reference finding.
     *
     * @minItems 1
     */
    readonly faces?: readonly string[];

    /** Draw choice conditions gating whether this layer applies. */
    readonly when?: IAutoMovieModelDeclaration.IOccurrence["when"];
  }

  /** Zero-thickness visual-only finish coat (paint, varnish, decal or printed image band). */
  export interface ICoat extends ICommon {
    readonly type: "coat";

    /** Optional material identifier supplying default appearance properties. */
    readonly material?: string;

    /**
     * Optional flat sRGB colour swatch override.
     *
     * @pattern ^#[0-9A-Fa-f]{6}$
     */
    readonly color?: IAutoMovieModelElement["color"];

    /**
     * Opacity in `[0, 1]`; opaque when absent.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly opacity?: IAutoMovieModelElement["opacity"];

    /**
     * Microfacet roughness in `[0, 1]`.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly roughness?: IAutoMovieModelElement["roughness"];

    /** Optional linear emissive RGB multiplier. */
    readonly emissive?: IAutoMovieColor;

    /** Marks a flush coat depth-biased toward the camera over its carrier. */
    readonly decal?: true;

    /** Optional metric image projection for printed bands, labels or graphics. */
    readonly image?: IImage;
  }

  /** Positive-thickness physical cover adding radial thickness, contact substance and annular mass. */
  export interface ICover extends ICommon {
    readonly type: "cover";

    /**
     * Physical cover thickness in metres, accumulated from inside outward.
     *
     * @exclusiveMinimum 0
     */
    readonly thickness: number;

    /** Physical substance identifier determining density, friction, contact and default look. */
    readonly substance: string;

    /**
     * Optional flat sRGB colour swatch override over the substance's default appearance.
     *
     * @pattern ^#[0-9A-Fa-f]{6}$
     */
    readonly color?: IAutoMovieModelElement["color"];

    /**
     * Opacity in `[0, 1]`; opaque when absent.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly opacity?: IAutoMovieModelElement["opacity"];

    /**
     * Microfacet roughness in `[0, 1]`.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly roughness?: IAutoMovieModelElement["roughness"];

    /** Optional linear emissive RGB multiplier. */
    readonly emissive?: IAutoMovieColor;

    /** Optional metric image projection on this cover's outer surface. */
    readonly image?: IImage;
  }
}
