import type { IAutoMovieModelDeclaration } from "../model/declaration/IAutoMovieModelDeclaration";
import type { IAutoMovieModelDrawing } from "../model/declaration/IAutoMovieModelDrawing";
import type { IAutoMovieModelElement } from "../model/declaration/IAutoMovieModelElement";
import type { IAutoMoviePartBoundary } from "./IAutoMoviePartBoundary";
import type { IAutoMoviePartPort } from "./IAutoMoviePartPort";
import type { IAutoMoviePartSurface } from "./IAutoMoviePartSurface";

/**
 * Single-solid or drawn-only primitive part with local ports and optional high-detail drawing.
 *
 * Physical solids supply positive measured kilograms, absolute volumetric density
 * in kg/m^3, or a positive relative allocation share in an assembly total.
 * The `"drawing"` weight variant contributes neither mass nor collider.
 */
export interface IAutoMoviePartLeaf {
  readonly type: "leaf";

  /** Local solid shape, optional material and mass rule, with numeric fields bindable to draw quantities. */
  readonly element: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>;

  /** Local ports exposed on this leaf, keyed by local port name. */
  readonly ports: Readonly<Record<string, IAutoMoviePartPort>>;

  /** Optional high-detail replacement form in this leaf's local frame. Absent draws the physical shape. */
  readonly drawing?: IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing["form"], string>;

  /** Optional usable contact or passage sites in this leaf's local frame. */
  readonly sites?: Readonly<Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartSurface, string>>>;

  /** Optional exportable visual boundaries on this leaf's support loft. Absent exposes no boundaries. */
  readonly boundaries?: Readonly<Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartBoundary, string>>>;
}

export namespace IAutoMoviePartLeaf {
  /** Supported primitive solid shapes for a leaf part. */
  export type Shape = Extract<
    IAutoMovieModelElement["shape"],
    { readonly type: "box" | "sphere" | "ring" | "tube" }
  >;

  /** Measured mass in kilograms. */
  export interface IMeasuredWeight {
    readonly type: "measured";

    /**
     * Positive measured mass in kilograms.
     *
     * @exclusiveMinimum 0
     */
    readonly kg: number;
  }

  /** Absolute volumetric mass density in kilograms per cubic metre. */
  export interface IDensityWeight {
    readonly type: "density";

    /**
     * Positive volumetric mass density in kilograms per cubic metre.
     *
     * @exclusiveMinimum 0
     */
    readonly kgPerM3: number;
  }

  /** Relative weight share within an enclosing assembly's explicit total mass budget. */
  export interface IAllocatedWeight {
    readonly type: "allocated";

    /**
     * Positive relative share of the enclosing assembly's unassigned mass residual.
     *
     * @exclusiveMinimum 0
     */
    readonly share: number;
  }

  /** Drawn-only leaf contributing neither mass nor collision solid. */
  export interface IDrawingWeight {
    readonly type: "drawing";
  }

  /** Physical mass rule for a leaf solid, or `"drawing"` for a visual-only leaf. */
  export type Weight =
    | IMeasuredWeight
    | IDensityWeight
    | IAllocatedWeight
    | IDrawingWeight;

  /** Physical geometry, optional material and mass rule of a leaf part. */
  export interface IElement {
    readonly shape: Shape;
    readonly material?: string;
    readonly weight: Weight;

    /**
     * The part is a closed shell, as `IAutoMovieModelElement.hollow` says: `true` for a wall
     * too thin to count, or the wall's thickness in metres. Its weight is that of the wall.
     * Absent, the mass fills the shape.
     */
    readonly hollow?: IAutoMovieModelElement["hollow"];
  }
}
