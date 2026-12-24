import type {
  IAutoMovieCompilerLocation,
  IAutoMovieCompilerNode,
  IAutoMovieCompilerReference,
  IAutoMovieDeclaration,
} from "../../compiler";
import type { IAutoMovieTransform } from "../../geometry/primitive/IAutoMovieTransform";
import type { IAutoMovieImage } from "../../material/IAutoMovieImage";
import type { IAutoMovieMaterial } from "../../material/IAutoMovieMaterial";
import type { IAutoMovieMeshGeometry } from "../IAutoMovieMeshGeometry";
import type { IAutoMovieModelOutput } from "../IAutoMovieModelOutput";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";
import type { IAutoMovieModelBend } from "./IAutoMovieModelBend";
import type { IAutoMovieModelConnection } from "./IAutoMovieModelConnection";
import type { IAutoMovieModelDistance } from "./IAutoMovieModelDistance";
import type { IAutoMovieModelDomeRadius } from "./IAutoMovieModelDomeRadius";
import type { IAutoMovieModelDraw } from "./IAutoMovieModelDraw";
import type { IAutoMovieModelElement } from "./IAutoMovieModelElement";
import type { IAutoMovieModelEllipseComplement } from "./IAutoMovieModelEllipseComplement";
import type { IAutoMovieModelEllipseRadius } from "./IAutoMovieModelEllipseRadius";
import type { IAutoMovieModelEntity } from "./IAutoMovieModelEntity";
import type { IAutoMovieModelForming } from "./IAutoMovieModelForming";
import type { IAutoMovieModelFragment } from "./IAutoMovieModelFragment";
import type { IAutoMovieModelIncline } from "./IAutoMovieModelIncline";
import type { IAutoMovieModelInscribedSide } from "./IAutoMovieModelInscribedSide";
import type { IAutoMovieModelJoint } from "./IAutoMovieModelJoint";
import type { IAutoMovieModelLight } from "./IAutoMovieModelLight";
import type { IAutoMovieModelLine } from "./IAutoMovieModelLine";
import type { IAutoMovieModelOctave } from "./IAutoMovieModelOctave";
import type { IAutoMovieModelPhysics } from "./IAutoMovieModelPhysics";
import type { IAutoMovieModelPolygonArea } from "./IAutoMovieModelPolygonArea";
import type { IAutoMovieModelProjection } from "./IAutoMovieModelProjection";
import type { IAutoMovieModelRelation } from "./IAutoMovieModelRelation";
import type { IAutoMovieModelRepeat } from "./IAutoMovieModelRepeat";
import type { IAutoMovieModelRig } from "./IAutoMovieModelRig";
import type { IAutoMovieModelRunLength } from "./IAutoMovieModelRunLength";
import type { IAutoMovieModelSectionSide } from "./IAutoMovieModelSectionSide";
import type { IAutoMovieModelSite } from "./IAutoMovieModelSite";
import type { IAutoMovieModelSwingClearance } from "./IAutoMovieModelSwingClearance";
import type { IAutoMovieModelVehicle } from "./IAutoMovieModelVehicle";

/**
 * Everything a family states about one model, as plain data. The model compiler
 * computes the geometry, placement, mass, contact frames and posed model from
 * it.
 *
 * Author literal values or dimension references. S0a alone resolves choices
 * and measured relationships, as in GarmentCode garmentcode/params.py:11–54.
 *
 * @template Id The model's joint and site ids.
 * @template Dimension The family's dimensions.
 * @todo Waits for the engine to roll bodies on contacts and to couple their
 *   joints. Then bodies, joints, contacts and couplings replace this type.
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

  /** Authored material definitions. Absent or empty means no named materials. */
  materials?: readonly IAutoMovieMaterial[];

  /** Optional rigid mount on a named joint or site, including imported rigs. */
  attachment?: IAutoMovieModelDeclaration.IAttachment;

  /** The entire frame carries passengers rigidly without a running gear model. Omit for other models. */
  rigidCarrier?: true;

  /** Declared running gear. Measure its geometry from the selected rest pose. */
  runningGear?: IAutoMovieModelDeclaration.INode<IAutoMovieModelVehicle<Id, Dimension>, Dimension>;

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

  /**
   * Stands the model on the floor: its parts are placed as declared, then all are
   * raised or lowered together until the lowest point lies at zero. Joints and
   * sites on the model's own frame read the floor. No model with a `skin` takes
   * it.
   */
  stands?: boolean;

  /**
   * The place that comes to lie over the model's origin, as the middle between
   * two bars set by a distance along a slope: its parts are placed as declared,
   * then all are moved together and level. Joints and sites on the model's own
   * frame read the moved origin. No model with a `skin` takes it.
   */
  origin?: IAutoMovieModelDeclaration.INode<IAutoMovieModelAnchor, Dimension>;

  /** How the parts meet. */
  connections?: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, Dimension>[];

  /** The joints at rest. */
  joints?: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelJoint<Id>, Dimension>[];

  /** The slender parts that bend as links on hinges. */
  bends?: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelBend, Dimension>[];

  /** The parts that a coordinate carries from one stated shape to another. */
  formings?: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelForming, Dimension>[];

  /** The contact sites. */
  sites?: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<Id>, Dimension>[];

  /** How far things keep apart, and what lies inside, on or above what. */
  relations?: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelRelation<Id>, Dimension>[];

  /** What motion laws read of a body that moves itself, such as an animal. */
  entity?: IAutoMovieModelDeclaration.INode<IAutoMovieModelEntity, Dimension>;

  /**
   * What its rig has beside what follows from the parts: how its joints are tied, spring,
   * give way and catch, its channels and its loose parts. Any model may state it, a thing
   * with one hinge as well as a body that moves itself.
   */
  rig?: IAutoMovieModelDeclaration.INode<IAutoMovieModelRig, Dimension>;

  /** The lights that it carries. */
  lights?: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelLight, Dimension>[];

  /** What the channels of its rig move in the picture. */
  outputs?: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelOutput, Dimension>[];

  /** The taut lines between moving parts. */
  lines?: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelLine, Dimension>[];

  /** The parts a hit breaks off. */
  fragments?: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelFragment, Dimension>[];

  /** Mass, material and contact data, or `null` for a drawn-only model. */
  physics: IAutoMovieModelDeclaration.INode<IAutoMovieModelPhysics, Dimension> | null;
}

export namespace IAutoMovieModelDeclaration {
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
    readonly wearer: IAutoMovieCompilerReference<"human" | "skin" | "model" | "supplied-model">;
    /** Must resolve in the selected wearer's rest frame table. */
    readonly target: "joint" | "site";
    readonly id: string;
    /**
     * Map mount coordinates to the target frame, with translation in metres.
     * At rest compose the wearer's target frame with this transform once
     * for both the mounted parts and their sites.
     */
    readonly frame: IAutoMovieTransform;
  }

  /** A declaration occurrence. The compiler expands only the selected option. */
  export type INode<Value, Dimension extends string> =
    IAutoMovieModelDeclaration.IBind<Value, Dimension> & IAutoMovieModelDeclaration.IOccurrence;

  export interface IOccurrence {
    /** Inherit the nearest explicit source while keeping the full path and repeat ordinals. */
    readonly location?: IAutoMovieCompilerLocation;
    /**
     * The choice it stands for. A list asks for all of them, each on an axis of its own.
     * Omission includes the occurrence in every variant.
     */
    readonly when?: IAutoMovieModelDeclaration.ICondition | readonly IAutoMovieModelDeclaration.ICondition[];
  }

  /** One option of one axis of the draw. */
  export interface ICondition {
    readonly axis: string;
    readonly option: string;
  }

  /**
   * Only numeric parameters accept named quantities.
   *
   * A reference retains the destination's units. Mesh buffers and nested declarations own their data.
   * A value with a mismatched unit or an unresolved shared dimension is left out with a finding.
   */
  export type IBind<Value, Dimension extends string> =
    Value extends (IAutoMovieCompilerNode & { readonly type: IAutoMovieDeclaration["type"] | "reference" }) | IAutoMovieMeshGeometry | IAutoMovieCompilerLocation | ArrayBufferView
      ? Value
      : Value extends number
        ? number extends Value
          ? Value | IAutoMovieModelDeclaration.IQuantity<Dimension> | IAutoMovieModelDeclaration.IArithmetic<Dimension>
          : Value
        : Value extends object
          ? { readonly [K in keyof Value]: IAutoMovieModelDeclaration.IBind<Value[K], Dimension> }
          : Value;

  /** Geometry measured once from named dimensions of the selected draw. */
  export type IMeasure<Dimension extends string = string> =
    | IAutoMovieModelDistance<Dimension>
    | IAutoMovieModelDomeRadius<Dimension>
    | IAutoMovieModelEllipseComplement<Dimension>
    | IAutoMovieModelIncline<Dimension>
    | IAutoMovieModelInscribedSide<Dimension>
    | IAutoMovieModelOctave<Dimension>
    | IAutoMovieModelPolygonArea<Dimension>
    | IAutoMovieModelProjection<Dimension>
    | IAutoMovieModelRunLength<Dimension>
    | IAutoMovieModelSectionSide<Dimension>
    | IAutoMovieModelSwingClearance<Dimension>
    | IAutoMovieModelEllipseRadius<Dimension>;

  /** A draw output, for example the car width shared by its landing doors. */
  export interface IQuantity<Dimension extends string = string> {
    /** Named dimension, resolved in the declared model's draw. */
    readonly dimension: Dimension;
    /** Omission refers to the local draw. */
    readonly model?: IAutoMovieCompilerReference<"model" | "supplied-model">;
    /** Inherit the occurrence location if no more specific use was authored. */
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
   * Validate both operands even when selecting an extremum. Reject
   * incompatible units, zero divisors and nonfinite values.
   * Measured and physical relationships remain distinct compiler services.
   */
  export interface IArithmetic<Dimension extends string> {
    readonly operator: "+" | "-" | "*" | "/" | "min" | "max";
    readonly left: number | IAutoMovieModelDeclaration.IQuantity<Dimension> | IAutoMovieModelDeclaration.IArithmetic<Dimension>;
    readonly right: number | IAutoMovieModelDeclaration.IQuantity<Dimension> | IAutoMovieModelDeclaration.IArithmetic<Dimension>;
    readonly location?: IAutoMovieCompilerLocation;
  }
}
