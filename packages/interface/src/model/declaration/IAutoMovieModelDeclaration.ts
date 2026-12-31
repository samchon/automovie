import type {
  IAutoMovieChoiceCondition,
  IAutoMovieCompilerLocation,
  IAutoMovieCompilerNode,
  IAutoMovieCompilerReference,
  IAutoMovieDeclaration,
  IAutoMovieGeneratorInputs,
} from "../../compiler";
import type { IAutoMovieTransform } from "../../geometry/primitive/IAutoMovieTransform";
import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieSweepSection } from "../../geometry/sweep/IAutoMovieSweepSection";
import type { IAutoMovieImage } from "../../material/IAutoMovieImage";
import type { IAutoMovieMaterial } from "../../material/IAutoMovieMaterial";
import type { IAutoMovieRigSymmetry } from "../../rig/IAutoMovieRigSymmetry";
import type { IAutoMovieMeshGeometry } from "../IAutoMovieMeshGeometry";
import type { IAutoMovieModelFit } from "../IAutoMovieModelFit";
import type { IAutoMovieModelOutput } from "../IAutoMovieModelOutput";
import type { IAutoMovieCountedGroup } from "./IAutoMovieCountedGroup";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";
import type { IAutoMovieModelBend } from "./IAutoMovieModelBend";
import type { IAutoMovieModelConnection } from "./IAutoMovieModelConnection";
import type { IAutoMovieModelDistance } from "./IAutoMovieModelDistance";
import type { IAutoMovieModelDraw } from "./IAutoMovieModelDraw";
import type { IAutoMovieModelDrawing } from "./IAutoMovieModelDrawing";
import type { IAutoMovieModelElement } from "./IAutoMovieModelElement";
import type { IAutoMovieModelEquation } from "./IAutoMovieModelEquation";
import type { IAutoMovieModelForming } from "./IAutoMovieModelForming";
import type { IAutoMovieModelFragment } from "./IAutoMovieModelFragment";
import type { IAutoMovieModelJoint } from "./IAutoMovieModelJoint";
import type { IAutoMovieModelLight } from "./IAutoMovieModelLight";
import type { IAutoMovieModelLine } from "./IAutoMovieModelLine";
import type { IAutoMovieModelMirror } from "./IAutoMovieModelMirror";
import type { IAutoMovieModelPhysics } from "./IAutoMovieModelPhysics";
import type { IAutoMovieModelRelation } from "./IAutoMovieModelRelation";
import type { IAutoMovieModelRepeat } from "./IAutoMovieModelRepeat";
import type { IAutoMovieModelRig } from "./IAutoMovieModelRig";
import type { IAutoMovieModelShapeExtrusion } from "./IAutoMovieModelShapeExtrusion";
import type { IAutoMovieModelShapeLoft } from "./IAutoMovieModelShapeLoft";
import type { IAutoMovieModelShapeSkin } from "./IAutoMovieModelShapeSkin";
import type { IAutoMovieModelSite } from "./IAutoMovieModelSite";
import type { IAutoMovieModelSolve } from "./IAutoMovieModelSolve";
import type { IAutoMovieModelUnknown } from "./IAutoMovieModelUnknown";

/**
 * Everything a family states about one model, as plain data. The model compiler
 * computes the geometry, placement, mass, contact frames and posed model from
 * it.
 *
 * Author literal values or dimension references. S0a alone resolves choices
 * and measured relationships from declared parameters.
 *
 * Motion reads the rig that the compiler makes from it: a link of the parts that
 * one joint carries, a contact of each site, and what `rig` adds, such as couplings.
 *
 * @template Id The model's joint and site ids.
 * @template Dimension The family's dimensions.
 */
export interface IAutoMovieModelDeclaration<
  Id extends string = string,
  Dimension extends string = string,
> extends IAutoMovieCompilerNode {
  readonly type: "model";

  /** Readable name, such as `dining chair`. */
  name: string;

  /** Authored dimensions. Derived quantities are sourced laws of the draw. */
  draw: IAutoMovieModelDraw<Dimension>;

  /** The parts, in the order the model lists them. */
  parts: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>[];

  /** Named members and their shared references, expanded before placing the parts. */
  readonly groups?: readonly IAutoMovieModelDeclaration.IGroup<Dimension>[];

  /**
   * Appearance overrides by declared part id. A swatch sets only the color.
   * Each copy of a repeated part inherits its coat. An omitted field keeps
   * the part's own value. Coats leave the solids, mass and joints unchanged.
   *
   * The compiler reports each unknown id at `coats.<id>` and applies the
   * remaining coats. An absent or empty map keeps every original appearance.
   */
  coats?: Readonly<Record<string, string | IAutoMovieModelDeclaration.ICoat>>;

  /** One visual replacement per rigid piece. Absent or empty keeps every part as drawn. */
  drawings?: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension>[];

  /** Authored material definitions. Absent or empty means no named materials. */
  materials?: readonly IAutoMovieMaterial[];

  /** Optional rigid mount on a named joint or site, including imported rigs. */
  attachment?: IAutoMovieModelDeclaration.IAttachment;

  /** Explicit S4 lower mass bound in kg as in MuJoCo boundmass. Omission forbids correction. */
  correction?: IAutoMovieModelDeclaration.IMassBound;

  /**
   * The images the parts' `texture` cites, carried with the model. Absent and
   * empty both mean no part is textured.
   */
  images?: readonly IAutoMovieImage[];

  /**
   * Parts that stand many times along a course. The copies take the place of the
   * first part repeated, one whole copy after another.
   */
  repeats?: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelRepeat, Dimension>[];

  /** The sides that are mirror images of stated ones. Each image follows its source in the lists. */
  mirrors?: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelMirror, Dimension>[];

  /**
   * Stands the model on the floor: its parts are placed as declared, then all are
   * raised or lowered together until the lowest point lies at zero. Joints and
   * sites on the model's own frame read the floor. A list names the parts that it
   * stands on, a repeated one with all its copies, and the others may then reach
   * below the floor: a fish lies on its belly, and its soft tail fin gives way.
   */
  stands?: boolean | readonly string[];

  /**
   * The place that comes to lie over the model's origin, as the middle between
   * two bars set by a distance along a slope: its parts are placed as declared,
   * then all are moved together and level. Joints and sites on the model's own
   * frame read the moved origin.
   */
  origin?: IAutoMovieModelDeclaration.INode<IAutoMovieModelAnchor, Dimension>;

  /** How the parts meet. */
  connections?: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, Dimension>[];

  /** Which parts lie in one another as built, and how deep. */
  fits?: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelFit.IDeclared, Dimension>[];

  /** The measures that the model finds by itself. */
  unknowns?: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelUnknown, Dimension>[];

  /** What its places satisfy, which decides the `unknowns`. */
  equations?: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelEquation, Dimension>[];

  /** The joints at rest. */
  joints?: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelJoint<Id>, Dimension>[];

  /**
   * Carrier names to resolve against the active joints after group expansion.
   * Each missing joint gives a finding for the part that requested it. The
   * declared attachments stay intact and an unattached part stays at the root.
   * Omit when there are no additional names to check.
   */
  readonly jointReferences?: readonly IAutoMovieModelDeclaration.IJointReference[];

  /** The slender parts that bend as links on hinges. */
  bends?: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelBend, Dimension>[];

  /** The parts that a coordinate carries from one stated shape to another. */
  formings?: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelForming, Dimension>[];

  /** The contact sites. */
  sites?: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<Id>, Dimension>[];

  /**
   * How far things keep apart, and what lies inside, on or above what.
   * The minimum lengths of `things` and `from` apply after active groups
   * append their part ids. An initial empty list takes all its ids from groups.
   */
  relations?: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelRelation<Id>, Dimension>[];

  /**
   * What its rig has beside what follows from the parts: its root, the places by which it
   * reaches, how its joints are tied, spring, give way and catch, its channels and its
   * loose parts. Any model may state it, a thing with one hinge as well as a body that
   * moves itself.
   */
  rig?: IAutoMovieModelDeclaration.INode<IAutoMovieModelRig, Dimension>;

  /** The lights that it carries. */
  lights?: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelLight, Dimension>[];

  /** What the channels of its rig move in the picture. */
  outputs?: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelOutput.IDeclared, Dimension>[];

  /** The taut lines between moving parts. */
  lines?: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelLine, Dimension>[];

  /** The parts a hit breaks off. */
  fragments?: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelFragment, Dimension>[];

  /** Mass, material and contact data, or `null` for a drawn-only model. */
  physics: IAutoMovieModelDeclaration.INode<IAutoMovieModelPhysics, Dimension> | null;
}

export namespace IAutoMovieModelDeclaration {
  /** A requested carrier. The joint's `carries` list determines the actual attachment. */
  export interface IJointReference {
    /** Rider name for findings. A rider may comprise several model elements. */
    readonly part: string;

    /** Requested joint name, preserved even when the selected model lacks it. */
    readonly joint: string;
  }

  /** A counted sequence in this model's draw. */
  export interface IGroup<Dimension extends string = string> extends IAutoMovieCountedGroup<IGroupBody<Dimension>> {
    /** Select this group before checking its count. Omission selects it for all choices. */
    readonly when?: IOccurrence["when"];

    /**
     * Unitless condition over constants and enclosing indices, evaluated before
     * checking the count. Zero skips the group. One or omission includes it
     * when the selected choices match.
     */
    readonly enabled?: IExpression<IAutoMovieCountedGroup.Index>;
  }

  /** Declarations appended together for one index, with the same scope as the model plus its indices. */
  export interface IGroupBody<Dimension extends string = string>
    extends Readonly<Partial<Pick<
      IAutoMovieModelDeclaration<string, Dimension | IAutoMovieCountedGroup.Index>,
      | "parts"
      | "drawings"
      | "repeats"
      | "connections"
      | "fits"
      | "joints"
      | "bends"
      | "formings"
      | "sites"
      | "relations"
      | "lines"
      | "outputs"
    >>> {
    /** Inner sequences that can refer to this index. */
    readonly groups?: readonly IGroup<Dimension>[];

    /** Set the model's physics once, where the model would otherwise have none. */
    readonly physics?: INode<IAutoMovieModelPhysics, Dimension | IAutoMovieCountedGroup.Index>;

    /** Append rig entries. Only one declaration may supply the root. */
    readonly rig?: IBind<
      Pick<IAutoMovieModelRig, "root" | "channels" | "couplings" | "symmetries" | "ends" | "sites" | "restPairs" | "carriers">,
      Dimension | IAutoMovieCountedGroup.Index
    >;

    /** Additional members of a symmetry, keyed by its id. */
    readonly symmetries?: IAutoMovieCountedGroup.Symmetries<Dimension>;

    /** Additional site ids fastening each yielding sheet, keyed by sheet part id. */
    readonly held?: Readonly<Record<string, readonly string[]>>;

    /** Additional part ids carried by each yielding sheet, keyed by sheet part id. */
    readonly sheetCarries?: Readonly<Record<string, readonly string[]>>;

    /** Additional carried parts, keyed by joint id. */
    readonly carries?: Readonly<Record<string, readonly string[]>>;

    /** Additional part ids carried by a bending member, keyed by bend id. */
    readonly bendCarries?: Readonly<Record<string, readonly string[]>>;

    /** Additional part names by zero-based index in the model's original fits. */
    readonly fitParts?: Readonly<Record<number, readonly string[]>>;

    /**
     * Append part ids to `things` in group order, after the original entries.
     * Indices start at zero in the model's own relations, before selection
     * and excluding relations contributed by groups. A missing index gives a finding.
     */
    readonly relationThings?: Readonly<Record<number, readonly string[]>>;

    /**
     * Append part ids to `from` in the same order and at the same indices as
     * `relationThings`. A missing index or a relation other than `apart` gives a finding.
     */
    readonly relationFrom?: Readonly<Record<number, readonly string[]>>;

    /** Additional parts in each cover's clearance list, keyed by site id. */
    readonly walls?: Readonly<Record<string, readonly string[]>>;

    /** Additional anchors on a places course, keyed by the first part in the repeat. */
    readonly places?: Readonly<Record<string, readonly IBind<
      IAutoMovieModelAnchor,
      Dimension | IAutoMovieCountedGroup.Index
    >[]>>;

    /** Outer boundary entries appended in order, keyed by extruded part id. */
    readonly outlines?: Readonly<Record<string, IBind<
      IAutoMovieModelShapeExtrusion["outer"],
      Dimension | IAutoMovieCountedGroup.Index
    >>>;

    /** Bodies appended in order to a group drawing, keyed by the drawing's target part id. */
    readonly drawingBodies?: Readonly<Record<string, IBind<
      IAutoMovieModelDrawing.IGroup["bodies"],
      Dimension | IAutoMovieCountedGroup.Index
    >>>;

    /** Corners appended to the polygon at a sweep drawing's first station, keyed by part id. */
    readonly sweepOutlines?: Readonly<Record<string, readonly IBind<
      IAutoMovieSweepSection.IPoint,
      Dimension | IAutoMovieCountedGroup.Index
    >[]>>;

    /** Additional hole outlines, keyed by extruded part id. */
    readonly holes?: IAutoMovieCountedGroup.Holes<Dimension>;

    /**
     * Append tubes in group order after the skin's original tubes, keyed by
     * part id. The minimum tube count applies after expansion.
     */
    readonly skinTubes?: Readonly<Record<string, IBind<
      IAutoMovieModelShapeSkin["tubes"],
      Dimension | IAutoMovieCountedGroup.Index
    >>>;

    /**
     * Append solid and bone ids in group order to a cover, keyed by skin part
     * id and zero-based index in its original tubes. The minimum list lengths
     * apply after expansion. A missing skin or non-cover target gives a finding.
     */
    readonly skinCovers?: Readonly<Record<string, Readonly<Record<
      number, Readonly<Pick<IAutoMovieModelShapeSkin.ICover, "parts" | "bones">>
    >>>>;

    /** Additional sections in sequence, keyed by lofted part id. */
    readonly lofts?: Readonly<Record<string, IBind<
      Pick<IAutoMovieModelShapeLoft, "outer" | "inner">,
      Dimension | IAutoMovieCountedGroup.Index
    >>>;
  }

  /** The surface properties a coat can replace, in the same units as the part's. */
  export type ICoat = Readonly<Pick<IAutoMovieModelElement, "color" | "roughness" | "opacity">>;

  export interface IMassBound {
    readonly type: "bound-mass";
    /**
     * Minimum corrected mass in kilograms.
     *
     * @exclusiveMinimum 0
     */
    readonly minimum: number;
    readonly source: string;
  }

  export interface IAttachment {
    readonly wearer: IAutoMovieCompilerReference<
      "model" | "supplied-model" | Exclude<keyof IAutoMovieGeneratorInputs, "garment" | "dressing">
    >;
    /** Must resolve in the selected wearer's rest frame table. */
    readonly target: "joint" | "site";
    readonly id: string;
    /**
     * Map mount coordinates to the target frame, with translation in metres.
     * At rest compose the wearer's target frame with this transform once
     * for both the mounted parts and their sites.
     */
    readonly frame: IAutoMovieTransform;
    /**
     * Moves the mounted model along a direction until it keeps a gap from parts of the
     * wearer at rest, as a saddle comes down on a back. Absent, it stands at `frame`,
     * whatever lies there.
     */
    readonly clear?: IAutoMovieModelDeclaration.IAttachmentClear;
  }

  /**
   * Where a mounted model comes to rest when it is brought back from far along
   * `toward`: at the first place where it is `gap` from one of the named parts.
   * `frame` still decides how it lies and where it is across that direction. A model
   * that meets nothing on that way stands at `frame`, and a finding tells it.
   */
  export interface IAttachmentClear {
    /**
     * The solid parts of the wearer that it meets, all that is nested in them
     * included. Those of a person are its joints, each with the flesh around it.
     */
    readonly parts: readonly string[];

    /** The way out, in the axes of the target frame, of any nonzero length. */
    readonly toward: IAutoMovieVector3;

    /**
     * Least distance between the solids, metres; 0 lets them touch.
     *
     * @minimum 0
     */
    readonly gap: number;
  }

  /** A declaration occurrence. The compiler expands only the selected option. */
  export type INode<Value, Dimension extends string> =
    IAutoMovieModelDeclaration.IBind<Value, Dimension> & IAutoMovieModelDeclaration.IOccurrence & {
      /**
       * Unitless condition evaluated after the draw choices. A comparison
       * gives 1 to include this occurrence and 0 to omit it. Without this
       * condition only the draw choices decide.
       */
      readonly enabled?: IAutoMovieModelDeclaration.IExpression<Dimension>;
    };

  export interface IOccurrence {
    /** Inherit the nearest explicit source while keeping the full path and repeat ordinals. */
    readonly location?: IAutoMovieCompilerLocation;
    /**
     * The options of the draw under which it stands. A list asks for all of them.
     * Omission includes the occurrence in every variant.
     */
    readonly when?: IAutoMovieChoiceCondition | readonly IAutoMovieChoiceCondition[];
  }

  /**
   * Only numeric parameters accept named quantities.
   *
   * A reference retains the destination's units. Mesh buffers and nested declarations own their data.
   * A value with a mismatched unit or an unresolved shared dimension is left out with a finding.
   */
  export type IBind<Value, Dimension extends string> =
    Value extends
      | (IAutoMovieCompilerNode & { readonly type: IAutoMovieDeclaration["type"] | "reference" })
      | { readonly part: { readonly type: "leaf" | "frame" | "import" | "assembly" | "reference" } }
      | IAutoMovieMeshGeometry
      | IAutoMovieCompilerLocation
      | ArrayBufferView
      ? Value
      : Value extends number
        ? number extends Value
          ? Value | Exclude<IAutoMovieModelDeclaration.IExpression<Dimension>, number>
          : Value
        : Value extends IAutoMovieRigSymmetry.IValue
          ? IBoundFields<Value, Dimension> & {
              /**
               * Unitless condition read before the coordinate and its map.
               * One or omission includes the value. Zero skips it.
               */
              readonly enabled?: IExpression<Dimension>;
            }
          : Value extends object
            ? IBoundFields<Value, Dimension>
            : Value;

  /** An object whose fields accept draw bindings for numeric values. */
  export type IBoundFields<Value, Dimension extends string> = {
    readonly [K in keyof Value]: IBind<Value[K], Dimension>;
  };

  /**
   * A size given by a geometric relation, such as a width from the length
   * once round or a signed offset from the length and slope of a line.
   */
  export type IMeasure<Dimension extends string = string> =
    | ITriangle<Dimension>
    | IAutoMovieModelDistance<Dimension>
    | IAutoMovieModelSolve<Dimension>;

  /**
   * Named sides and angles of a right triangle. Sides share one unit,
   * metres or ratios. The angle runs in degrees from the positive run
   * towards the positive rise. An inverse with no unique answer is told.
   */
  export type ITriangle<D extends string = string> =
    | {
        /** Signed run (along) or rise (across) of a signed length. */
        readonly type: "projection";
        readonly length: D;
        readonly angle: D;
        readonly axis: "along" | "across";
      }
    | {
        /** Signed length from its run (along) or rise (across). */
        readonly type: "incline";
        readonly projection: D;
        readonly angle: D;
        readonly axis: "along" | "across";
      }
    | {
        /** Signed run at the stated rise and inclination. */
        readonly type: "run";
        readonly rise: D;
        readonly angle: D;
      }
    | {
        /** Angle in degrees from -180 to 180 of a nonzero displacement. */
        readonly type: "inclination";
        readonly rise: D;
        readonly run: D;
      }
    | {
        /** Signed offset at a nonnegative distance and a known perpendicular offset. */
        readonly type: "offset";
        readonly distance: D;
        readonly perpendicular: D;
        readonly sense: "positive" | "negative";
      };

  /** A draw output, for example the car width shared by its landing doors. */
  export interface IQuantity<Dimension extends string = string> {
    /** Named dimension, resolved in the declared model's draw. */
    readonly dimension: Dimension;
    /** Omission refers to the local draw. */
    readonly model?: IAutoMovieCompilerReference<"model" | "supplied-model" | "part-model">;
    /** Inherit the occurrence location if no more specific use was authored. */
    readonly location?: IAutoMovieCompilerLocation;
  }

  /**
   * A formula over named dimensions and numbers.
   *
   * It says how one quantity follows from others, such as the side of a square inside a
   * circle or the rise of a sloped board. Its units are checked, so a formula that adds a
   * length to an area is told.
   */
  export type IExpression<Dimension extends string> =
    | number
    | IAutoMovieModelDeclaration.IQuantity<Dimension>
    | IAutoMovieModelDeclaration.IArithmetic<Dimension>
    | IAutoMovieModelDeclaration.IFunction<Dimension>
    | IAutoMovieModelDeclaration.IOrdered<Dimension>;

  /**
   * Select a value by the ascending rank of its key.
   *
   * Equal keys retain declaration order. Both lists are read in full.
   * Within each list, literals take the common unit of its other entries.
   * The result has the unit of the values, independent of the keys.
   */
  export interface IOrdered<Dimension extends string> {
    readonly function: "ordered";

    /** @minItems 1 */
    readonly by: readonly IExpression<Dimension>[];

    /**
     * One value per key, in the same order.
     *
     * @minItems 1
     */
    readonly values: readonly IExpression<Dimension>[];

    /** Unitless whole rank from zero through the number of keys minus one. */
    readonly index: IExpression<Dimension>;
    readonly location?: IAutoMovieCompilerLocation;
  }

  /**
   * Ordinary arithmetic over the same placement's chosen dimensions.
   *
   * Addition, subtraction, minimum and maximum preserve the common unit.
   * A literal in these operations takes the other operand's unit. A literal
   * factor is dimensionless beside a measure with a unit; beside a plain ratio
   * it may be a rate, such as 180 degrees for each half turn. Two lengths multiply to an area in `m2`, and
   * an area and a length to a volume in `m3`. Division reverses both.
   * When a ratio is required, a bare literal on either side of division
   * takes the other operand's unit. Otherwise a literal scales a measure
   * or divides by it with the usual reciprocal unit. Named quantities
   * always retain their declared units. A power `^`
   * takes a plain number as its exponent and multiplies the exponents of the unit by it.
   * The comparison `>` takes operands of the same dimension and gives a plain number,
   * 1 when the left is strictly greater than the right and 0 otherwise.
   * Both operands are read even when an extremum takes one. Incompatible units, a zero
   * divisor and a value that is not finite are told.
   */
  export interface IArithmetic<Dimension extends string> {
    readonly operator: "+" | "-" | "*" | "/" | "^" | "min" | "max" | ">";
    readonly left: IAutoMovieModelDeclaration.IExpression<Dimension>;
    readonly right: IAutoMovieModelDeclaration.IExpression<Dimension>;
    readonly location?: IAutoMovieCompilerLocation;
  }

  /**
   * A function of one quantity.
   *
   * A root divides the exponents of the unit, so the square root of an area is a length.
   * `sin`, `cos` and `tan` read degrees and give a ratio, and `asin`, `acos` and `atan`
   * read a ratio and give degrees. `exp`, `ln` and `floor` read and give unitless
   * numbers. `floor` gives the greatest integer no larger than the input.
   * A value outside the domain of the function is told.
   */
  export interface IFunction<Dimension extends string> {
    readonly function: "sqrt" | "cbrt" | "exp" | "ln" | "floor" | "sin" | "cos" | "tan" | "asin" | "acos" | "atan";
    readonly of: IAutoMovieModelDeclaration.IExpression<Dimension>;
    readonly location?: IAutoMovieCompilerLocation;
  }
}
