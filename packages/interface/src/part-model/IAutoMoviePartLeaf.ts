import type { IAutoMovieColor } from "../color/IAutoMovieColor";
import type { IAutoMovieModelAnchor } from "../model/declaration/IAutoMovieModelAnchor";
import type { IAutoMovieModelDeclaration } from "../model/declaration/IAutoMovieModelDeclaration";
import type { IAutoMovieModelDrawing } from "../model/declaration/IAutoMovieModelDrawing";
import type { IAutoMovieModelElement } from "../model/declaration/IAutoMovieModelElement";
import type { IAutoMovieModelPhysics } from "../model/declaration/IAutoMovieModelPhysics";
import type { IAutoMovieModelSite } from "../model/declaration/IAutoMovieModelSite";
import type { IAutoMovieModelSubstance } from "../model/declaration/IAutoMovieModelSubstance";
import type { IAutoMoviePartBoundary } from "./IAutoMoviePartBoundary";
import type { IAutoMoviePartForm } from "./IAutoMoviePartForm";
import type { IAutoMoviePartFrame } from "./IAutoMoviePartFrame";
import type { IAutoMoviePartLaws } from "./IAutoMoviePartLaws";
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
export interface IAutoMoviePartLeaf extends IAutoMoviePartLaws {
  readonly type: "leaf";

  /** Local solid shape, optional material and mass rule, with numeric fields bindable to draw quantities. */
  readonly element: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>;

  /** Local ports exposed on this leaf, keyed by local port name. */
  readonly ports: Readonly<Record<string, IAutoMoviePartLeaf.IPort>>;

  /** Optional high-detail replacement form in this leaf's local frame. Absent draws the physical shape. */
  readonly drawing?: IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing["form"], string>;

  /**
   * Places along one axis of this leaf that have to rise strictly in the listed order. State
   * them where `element.shape` allows any order, as a `loft` and the profile of a `ring` do.
   * Leave them out where the shape itself asks for the order, as the stations of a `tube` do.
   *
   * A place that does not lie above the one before it is an error at its `path`. The list
   * moves nothing, and the shape is still built as stated. Absent or empty, no order is asked.
   */
  readonly rising?: readonly IAutoMoviePartLeaf.IRisingPlace[];

  /** Optional usable contact or passage sites in this leaf's local frame. */
  readonly sites?: Readonly<Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>>>;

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
  /** One authored place in a rising order. */
  export interface IRisingPlace {
    /**
     * The input that gave the place, relative to this leaf, such as `["stations", 2, "y"]`.
     * It names a field of the operation that declared the leaf and need not be one of the leaf.
     */
    readonly path: readonly (string | number)[];

    /** Signed coordinate along the common axis, in leaf metres. */
    readonly value: IAutoMovieModelDeclaration.IExpression<string>;
  }

  /** A mounting frame on this leaf. */
  export interface IPort extends IAutoMoviePartPort {
    /** Place the port on the physical shape. Absent, use the stated frame. */
    readonly project?: IAutoMovieModelDeclaration.IBind<IProjection, string>;
  }

  /** A contact or passage on this leaf. */
  export interface ISurface extends IAutoMoviePartSurface {
    /** Place the site on the physical shape. Absent, use the stated frame. */
    readonly project?: IProjection;

    /**
     * Bending strength of a solid round section fixed at one end. It gives the
     * transverse force in newtons at this site that breaks the section at its
     * root, neglecting its own weight. The lever arm uses the projected
     * origin when present. Without a valid strength the site remains
     * available with no known load limit.
     */
    readonly bears?: IBears;
  }

  /**
   * Place a frame on the leaf's shape at rest, independent of its drawing.
   * A failed projection omits that port or site and reports a finding there.
   */
  export type IProjection = IFarthest | IRay | IArc | IEdge | IBounds | IAlong;

  /**
   * Apply the local frame at a station along a strut, path or tube.
   *
   * Follow the centreline in point order, from low to high Y for a tube.
   * Use the outgoing tangent at a corner and the incoming one at the end.
   * Project the section's across direction onto the normal plane, or
   * project +X then +Z when +X is parallel and no direction was stated.
   * The binormal is tangent cross normal.
   */
  export interface IAlong {
    readonly type: "along";
    /**
     * Share of centreline length from the first end.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly fraction: number;
    /**
     * Direction of +Y. The corresponding +X is normal, binormal or tangent
     * in the same order.
     *
     * @default "tangent"
     */
    readonly axis?: "tangent" | "normal" | "binormal";
  }

  /**
   * Add the frame's `xyz` to a place of the shape's bounds, keeping the frame's orientation.
   *
   * It also works on a leaf whose weight is `"drawing"`. The top of a deck is `{ y: "max" }`,
   * and the middle of its left edge there `{ x: "min", y: "max" }`.
   */
  export interface IBounds {
    readonly type: "bounds";

    /**
     * Place per leaf axis, with `"center"` midway between the bounds.
     * An omitted axis keeps the leaf's origin.
     */
    readonly align: Readonly<Partial<Record<"x" | "y" | "z", "min" | "center" | "max">>>;
  }

  /** Add the frame's `xyz` to the farthest point, keeping the frame's orientation. */
  export interface IFarthest {
    readonly type: "farthest";

    /** Nonzero direction in the leaf's axes. Its length does not matter. */
    readonly toward: readonly [number, number, number];
  }

  /**
   * Cast a ray from the frame's `xyz` in leaf metres. Use the first forward
   * entry or the last forward exit across the leaf's solids. An entry ray
   * starting inside a solid or a ray with no forward hit fails.
   */
  export interface IRay {
    readonly type: "enter" | "exit";

    /** Nonzero direction in the leaf's axes. Its length does not matter. */
    readonly toward: IFarthest["toward"];

    /**
     * Signed distance in metres from the hit along the outward unit normal.
     * Positive moves outward and negative moves inward. Defaults to zero.
     * A nonzero distance requires a defined normal even when the frame keeps its orientation.
     */
    readonly normalOffset?: number;

    /**
     * Translation in leaf axes after `normalOffset`, in metres.
     * Defaults to `[0, 0, 0]`. Neither shift changes the selected hit or its normal.
     */
    readonly offset?: IAutoMoviePartFrame["xyz"];

    /**
     * Turn `+Y` to the outward normal and keep `+X` along its projection
     * onto the tangent plane. If `+X` is normal to it, keep `+Z` instead.
     * Absent, keep the stated orientation.
     */
    readonly normal?: true;
  }

  /**
   * Apply the stated frame in the frame of an elliptic arc of a `path`.
   * Its `+X` follows the arc and `+Y` points out of the ellipse. A missing
   * arc or an angle outside it gives a finding.
   */
  export interface IArc extends Readonly<IAutoMovieModelAnchor.IArc> {
    readonly type: "arc";
  }

  /** Station on a straight outer edge at mid-depth of a straight extrusion. */
  export interface IEdge extends Readonly<IAutoMovieModelAnchor.IEdge> {
    readonly type: "edge";

    /**
     * Read the frame's offset and orientation in leaf axes when set.
     * Otherwise use the station axes, with +X along the ring in authored
     * order and +Y outward for either winding.
     */
    readonly axes?: "leaf";
  }

  /** Strength and fixed point of a straight, solid circular section. */
  export interface IBears extends Readonly<Pick<IAutoMovieModelSite.IBears, "rupture">> {
    /** Fixed point in leaf metres. Its axial distance to the site must be positive. */
    readonly root: IAutoMoviePartFrame["xyz"];
  }

  /**
   * Solid or patterned shapes of a leaf part. A `from`, `to` or point of a shape is a place
   * in the leaf's own frame, `{ part: null }`. A span may separately
   * name sibling surfaces in `surfaceEnds` to terminate its local course.
   */
  export type Shape = Extract<
    IAutoMovieModelElement["shape"],
    {
      readonly type:
        | "bar" | "blade" | "box" | "capsule" | "cone" | "convex" | "cylinder" | "dome" | "ellipsoid"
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

  /**
   * Part of the enclosing mass budget, by share or volume. When neither
   * field is given, a use may instead supply `densityFrom` to determine
   * the mass before the remaining budget is divided.
   */
  export interface IAllocatedWeight {
    readonly type: "allocated";

    /**
     * Relative share of the mass that is left, independent of volume. Mutually exclusive
     * with {@link density}. With no share, density or `densityFrom` on the use,
     * the measured volume with relative density 1 decides. Volume-weighted parts count as one share of 1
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

    /** Linear colour before lighting. Overrides `color` and the substance's swatch. */
    readonly baseColor?: IAutoMovieColor;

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
