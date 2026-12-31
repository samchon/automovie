import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMaterial } from "../material/IAutoMovieMaterial";
import type { IAutoMovieModelEllipticArc } from "../model/declaration/IAutoMovieModelEllipticArc";
import type { IAutoMovieModelShape } from "../model/declaration/IAutoMovieModelShape";
import type { IAutoMovieModelShapeExtrusion } from "../model/declaration/IAutoMovieModelShapeExtrusion";
import type { IAutoMovieGarmentDeclaration } from "./IAutoMovieGarmentDeclaration";

/**
 * A solid part at a site of a garment, such as a button, the slider of a zipper, a buckle
 * or a rivet.
 *
 * It stays stiff and follows the cloth at its site, weighs there, is drawn with the garment,
 * and a hand that takes the site takes the solid. It opens and closes nothing by itself. What
 * it fastens is a closure.
 *
 * @example
 *   A button of 0.3 g that lies on the outer side of a collar's end.
 *   ```ts
 *   const button: IAutoMovieGarmentSolid = {
 *     id: "topButton", site: "topButton", mass: 0.0003,
 *     shape: { type: "cylinder", radius: 0.0055, height: 0.0025 },
 *     turn: { x: 90 }, offset: { z: 0.00125 },
 *   };
 *   ```
 */
export interface IAutoMovieGarmentSolid extends IAutoMovieGarmentSolid.IBody {
  /**
   * Unique among the garment's solids. In the picture of a dressing it is the part
   * `layer.<layer>/<id>`.
   *
   * @minLength 1
   */
  readonly id: string;

  /** The garment has the solid only under this condition. */
  readonly when?: IAutoMovieGarmentDeclaration.IPresence;

  /** Id of the garment's site that it follows. Without that site the garment has no such solid. */
  readonly site: string;
}
export namespace IAutoMovieGarmentSolid {
  /**
   * What a solid is, wherever it is fixed. State either its explicit `mass` in kilograms
   * or its bulk `density` in kg/m³ so the compiler derives mass from the shape's volume.
   * Omitting both draws the solid at zero mass with a finding; supplying both uses `mass`
   * with a finding.
   */
  export interface IBody {
    readonly shape: IAutoMovieGarmentSolid.Shape;

    /**
     * Shift of the shape's origin from the site, metres along the site's axes. Absent, it lies
     * in the site, half of it on either side of the cloth.
     */
    readonly offset?: Readonly<Partial<Record<"x" | "y" | "z", IAutoMovieGarmentDeclaration.Amount>>>;

    /** Turn after the offset, degrees about X, then the turned Y, then the turned Z. */
    readonly turn?: Readonly<Partial<IAutoMovieVector3>>;

    /**
     * Mass in kilograms, which hangs on the cloth at the site. State this or `density`;
     * when both are supplied, `mass` takes precedence with a finding, and when neither
     * is supplied, the solid is drawn at zero mass with a finding.
     *
     * @exclusiveMinimum 0
     */
    readonly mass?: number;

    /**
     * Bulk density in kilograms per cubic metre, from which the compiler derives mass from
     * the built shape's volume. State this or `mass`; ignored with a finding when `mass`
     * is also supplied.
     *
     * @exclusiveMinimum 0
     */
    readonly density?: number;

    /** Absent: the material of a part that states none. */
    readonly material?: IAutoMovieGarmentSolid.Material;
  }

  /** A material of one surface, without a pattern or layers over it. */
  export type Material = Omit<IAutoMovieMaterial, "overlays" | "procedural">;

  /**
   * A flat outline with its holes and its thickness, such as the frame of a buckle. A garment
   * has no anchors, so its corners are stated.
   */
  export interface IPlate extends Pick<
    IAutoMovieModelShapeExtrusion,
    "type" | "wall" | "depth"
  > {
    readonly outer: readonly (IVertex | IAutoMovieModelEllipticArc)[];
    readonly holes?: readonly (readonly (IVertex | IAutoMovieModelEllipticArc)[])[];
  }

  /** Position in the solid's XY plane, in metres or named garment figures in metres. */
  export interface IVertex {
    readonly x: IAutoMovieGarmentDeclaration.Amount;
    readonly y: IAutoMovieGarmentDeclaration.Amount;
  }

  /** The shapes of a model's part that are solid and name no other part. */
  export type Shape = IPlate | Extract<
    IAutoMovieModelShape,
    {
      type:
        | "box"
        | "sphere"
        | "capsule"
        | "cylinder"
        | "cone"
        | "dome"
        | "ellipsoid"
        | "ring"
        | "torus"
        | "tube";
    }
  >;
}
