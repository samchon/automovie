import type { IAutoMovieColor } from "../color/IAutoMovieColor";
import type { IAutoMovieModelDeclaration } from "../model/declaration/IAutoMovieModelDeclaration";
import type { IAutoMovieModelDrawing } from "../model/declaration/IAutoMovieModelDrawing";
import type { IAutoMovieModelElement } from "../model/declaration/IAutoMovieModelElement";
import type { IAutoMovieModelPhysics } from "../model/declaration/IAutoMovieModelPhysics";
import type { IAutoMovieModelSubstance } from "../model/declaration/IAutoMovieModelSubstance";
import type { IAutoMoviePartBoundary } from "./IAutoMoviePartBoundary";
import type { IAutoMoviePartForm } from "./IAutoMoviePartForm";
import type { IAutoMoviePartLayer } from "./IAutoMoviePartLayer";
import type { IAutoMoviePartPort } from "./IAutoMoviePartPort";
import type { IAutoMoviePartSurface } from "./IAutoMoviePartSurface";
import type { IAutoMoviePartYield } from "./IAutoMoviePartYield";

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

  /**
   * How the leaf gives way under load. Absent, it is rigid. A drawn-only leaf cannot give way,
   * and a cord or a sheet has no `form`.
   */
  readonly yields?: IAutoMovieModelDeclaration.IBind<IAutoMoviePartYield, string>;

  /** Shapes between which a control of the leaf takes it. Absent, it keeps its own. */
  readonly form?: IAutoMovieModelDeclaration.IBind<IAutoMoviePartForm, string>;

  /**
   * Optional ordered inside-out surface layers (zero-thickness visual `"coat"` layers and
   * positive-thickness physical `"cover"` layers) on the whole part or named face zones (#8822).
   */
  readonly layers?: readonly IAutoMovieModelDeclaration.IBind<IAutoMoviePartLayer, string>[];

  /**
   * How the thing flies, rebounds and ends a flight, measured as a whole. It counts for the
   * part that is the root of a model. A part that another one uses does not fly alone, and
   * its statement is not read there. Absent, each is unknown.
   */
  readonly flight?: IAutoMovieModelDeclaration.IBind<
    Pick<IAutoMovieModelPhysics, "drag" | "restitution" | "outcome">,
    string
  >;
}

export namespace IAutoMoviePartLeaf {
  /**
   * Solid or patterned shapes of a leaf part. A `from`, `to` or point of a shape is a place
   * in the leaf's own frame, `{ part: null }`, and never names another part.
   */
  export type Shape = Extract<
    IAutoMovieModelElement["shape"],
    {
      readonly type:
        | "bar" | "box" | "capsule" | "cone" | "convex" | "cylinder" | "dome" | "ellipsoid"
        | "extrusion" | "loft" | "oval" | "path" | "pattern" | "plate" | "ring" | "sphere"
        | "stone" | "strut" | "torus" | "tube";
    }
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

    /**
     * Identical pieces of material inside one envelope. Their combined volume
     * determines the mass, distributed over the leaf as for a measured mass.
     * Only the leaf supplies collision geometry. Absent, use the leaf's volume.
     */
    readonly stock?: {
      /**
       * Positive safe integer count of identical pieces.
       *
       * @minimum 1
       * @maximum 9007199254740991
       * @multipleOf 1
       */
      readonly count: number;

      /** One piece, measured once in the leaf's frame for the whole stock. */
      readonly shape: Shape;
    };
  }

  /** Part of what an enclosing assembly's `totalKg` leaves, by a stated share or by volume. */
  export interface IAllocatedWeight {
    readonly type: "allocated";

    /**
     * Relative share of the mass that is left, independent of volume. Mutually exclusive
     * with {@link density}. Absent beside absent `density`, the measured volume with relative
     * density 1 decides: volume-weighted parts of the assembly count as one share of 1
     * together beside any parts that state `share`. A part whose wall is too thin for a
     * volume states `share`.
     *
     * @exclusiveMinimum 0
     */
    readonly share?: number;

    /**
     * Dimensionless relative density multiplying the part's measured volume among the
     * volume-weighted allocated parts of its enclosing assembly; 1 when neither `share` nor
     * `density` is stated. Zero gives a weightless part that still has a collider. Mutually
     * exclusive with {@link share}.
     *
     * @minimum 0
     */
    readonly density?: number;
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

  /**
   * Physical geometry, surface and mass rule of a leaf part.
   *
   * Each of `color`, `roughness` and `metallic` overrides the corresponding
   * material value. Without a name or substance, the physical material is unknown.
   *
   * Part assembly checks `opacity`, `roughness` and `metallic` in that order.
   * It draws each out-of-range value at the nearest endpoint. The compiler
   * returns the findings in input path order.
   */
  export interface IElement {
    readonly shape: Shape;

    /**
     * Material identifier. If it differs from `substance.id`, the compiler
     * reports a conflict here and uses the inline substance.
     */
    readonly material?: string;

    /** Inline material record. Its id supplies the material name when omitted. */
    readonly substance?: IAutoMovieModelSubstance;

    /**
     * Flat sRGB swatch. If neither the element nor its material states one,
     * a warning names the grey used for drawing.
     *
     * @pattern ^#[0-9A-Fa-f]{6}$
     */
    readonly color?: IAutoMovieModelElement["color"];

    /**
     * Opacity; opaque when absent. Zero keeps the part's mass and collider without drawing it.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly opacity?: IAutoMovieModelElement["opacity"];

    /**
     * Microfacet roughness. If neither the element nor its material states it,
     * a warning names the part and the value used for drawing.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly roughness?: IAutoMovieModelElement["roughness"];

    /**
     * Metallic factor. Defaults to zero if neither the element nor its material states it.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly metallic?: IAutoMovieModelSubstance.IAppearance["metallic"];

    /**
     * Linear emissive RGB multiplier adding surface radiance without creating a scene light,
     * as on `IAutoMovieMaterial.emissive`. Absent, non-emitting.
     */
    readonly emissive?: IAutoMovieColor;

    /**
     * Marks a flush coat or graphic layer depth-biased toward the camera over its carrier,
     * as on `IAutoMovieMaterial.decal`. Absent, ordinary surface depth.
     */
    readonly decal?: true;
    readonly weight: Weight;

    /**
     * The part is a closed shell, as `IAutoMovieModelElement.hollow` says: `true` for a wall
     * too thin to count, or the wall's thickness in metres. Its weight is that of the wall.
     * Absent, the mass fills the shape.
     */
    readonly hollow?: IAutoMovieModelElement["hollow"];
  }
}
