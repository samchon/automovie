import type { IAutoMovieModelDeclaration, IAutoMoviePartLeaf } from "@automovie/interface";

import { declareContactBears } from "../../internal/primitives/contact/declareContactBears";
import { declareContactEdge } from "../../internal/primitives/contact/declareContactEdge";
import { declareContactFace } from "../../internal/primitives/contact/declareContactFace";
import { declareContactGrip } from "../../internal/primitives/contact/declareContactGrip";
import { declareContactHandle } from "../../internal/primitives/contact/declareContactHandle";
import { declareContactInside } from "../../internal/primitives/contact/declareContactInside";
import { declareContactLedge } from "../../internal/primitives/contact/declareContactLedge";
import { declareContactMount } from "../../internal/primitives/contact/declareContactMount";
import { declareContactMouth } from "../../internal/primitives/contact/declareContactMouth";
import { declareContactOf } from "../../internal/primitives/contact/declareContactOf";
import { declareContactOpening } from "../../internal/primitives/contact/declareContactOpening";
import { declareContactPad } from "../../internal/primitives/contact/declareContactPad";
import { declareContactPoint } from "../../internal/primitives/contact/declareContactPoint";
import { declareContactRest } from "../../internal/primitives/contact/declareContactRest";
import { declareContactRound } from "../../internal/primitives/contact/declareContactRound";
import { declareContactSeat } from "../../internal/primitives/contact/declareContactSeat";
import { declareContactTip } from "../../internal/primitives/contact/declareContactTip";
import { declareContactTop } from "../../internal/primitives/contact/declareContactTop";
import { declareContactWay } from "../../internal/primitives/contact/declareContactWay";
import { declareContactWear } from "../../internal/primitives/contact/declareContactWear";

/**
 * Contacts in the local frame of a part, with `+Y` outward and `+X` along a held edge.
 *
 * Site role surfaces and `+Y` axes follow the role table on `IAutoMoviePartSurface`.
 */
export namespace AutoMovieArchetypeContact {
  type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** A bindable site declaration on a part leaf. */
  export type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

  /** A measured bending load limit on a round section fixed at one end. */
  export type Bearing = NonNullable<Site["bears"]>;

  /** A projection placing a site on a physical shape. */
  export type Projection = NonNullable<Site["project"]>;

  /** Common authored site fields present on every contact operation. */
  export interface IBase {
    /** Local frame of the site in its owning part. */
    readonly frame: Site["frame"];
    /** Material of the surface when it differs from the part's material. */
    readonly material?: string;
    /** Directions held while touching the site. */
    readonly holds?: Site["holds"];
    /** Bending load limit for a solid round section. */
    readonly bears?: Bearing;
    /** Optional projection onto the part's physical shape. */
    readonly project?: Projection;
    /** Draw choice conditions gating this site. */
    readonly when?: Site["when"];
  }

  /** Rectangular patch geometry in metres. */
  export interface IRectangleGeometry {
    readonly width: Measure;
    readonly depth: Measure;
  }

  /** Circular patch geometry in metres. */
  export interface IRoundGeometry {
    readonly radius: Measure;
  }

  /** Circular patch or rim geometry with optional rim thickness in metres. */
  export interface IRoundRimGeometry extends IRoundGeometry {
    readonly thickness?: Measure;
  }

  export interface IGripShape {
    readonly type: "grip";
    readonly length: Measure;
    readonly radius: Measure;
  }

  export interface IHandleShape {
    readonly type: "handle";
    readonly length: Measure;
    readonly radius: Measure;
  }

  export interface IEdgeShape {
    readonly type: "edge";
    readonly length: Measure;
  }

  export interface ILedgeShape {
    readonly type: "ledge";
    readonly length: Measure;
    readonly thickness: Measure;
  }

  export interface IRoundShape extends IRoundRimGeometry {
    readonly type: "round";
  }

  export interface IPadShape extends IRectangleGeometry {
    readonly type: "pad";
  }

  export interface ISeatShape extends IRectangleGeometry {
    readonly type: "seat";
  }

  export interface IPointShape {
    readonly type: "point";
  }

  export interface IOpeningShape {
    readonly type: "opening";
    readonly width: Measure;
    readonly height: Measure;
    readonly depth?: Measure;
  }

  export interface IMouthShape extends IRoundRimGeometry {
    readonly type: "mouth";
  }

  export type IWearShape =
    | { readonly type: "wear"; readonly width: Measure; readonly depth: Measure }
    | { readonly type: "wear"; readonly radius: Measure };
  export type IRestShape =
    | { readonly type: "rest"; readonly width: Measure; readonly depth: Measure }
    | { readonly type: "rest"; readonly radius: Measure };
  export type ITopShape =
    | { readonly type: "top"; readonly width: Measure; readonly depth: Measure }
    | { readonly type: "top"; readonly radius: Measure };
  export type IInsideShape =
    | { readonly type: "inside"; readonly width: Measure; readonly depth: Measure }
    | { readonly type: "inside"; readonly radius: Measure };
  export type IFaceShape =
    | { readonly type: "face"; readonly width: Measure; readonly depth: Measure }
    | { readonly type: "face"; readonly radius: Measure };

  export interface ITipShape {
    readonly type: "tip";
  }

  export interface IMountShape {
    readonly type: "mount";
  }

  export interface IWayShape {
    readonly type: "way";
    readonly width: Measure;
    readonly height: Measure;
    readonly depth: Measure;
  }

  /** Every shape accepted by {@link of}. */
  export type IShape =
    | IGripShape
    | IHandleShape
    | IEdgeShape
    | ILedgeShape
    | IRoundShape
    | IPadShape
    | ISeatShape
    | IPointShape
    | IOpeningShape
    | IMouthShape
    | IWearShape
    | IRestShape
    | ITopShape
    | IInsideShape
    | IFaceShape
    | ITipShape
    | IMountShape
    | IWayShape;

  /** Inputs of one typed contact site. */
  export interface IInput extends IBase {
    readonly shape: IShape;
  }

  export interface IGripInput extends IBase {
    readonly length: Measure;
    readonly radius: Measure;
  }

  export interface IHandleInput extends IBase {
    readonly length: Measure;
    readonly radius: Measure;
  }

  export interface IEdgeInput extends IBase {
    readonly length: Measure;
  }

  export interface ILedgeInput extends IBase {
    readonly length: Measure;
    readonly thickness: Measure;
  }

  /** Inputs of a circular face or rim. */
  export type IRoundInput = IBase & IRoundRimGeometry;

  /** Inputs of a rectangular pad. */
  export type IPadInput = IBase & IRectangleGeometry;

  /** Inputs of a seat rectangle. */
  export type ISeatInput = IBase & IRectangleGeometry;

  /** Inputs of an opening site. */
  export interface IOpeningInput extends IBase {
    readonly width: Measure;
    readonly height: Measure;
    readonly depth?: Measure;
  }

  /** Inputs of a circular mouth site. */
  export type IMouthInput = IBase & IRoundRimGeometry;

  /** Inputs of a rectangular patch role. */
  export type IRectanglePatchInput = IBase & IRectangleGeometry;

  /** Inputs of a circular patch role. */
  export type IRoundPatchInput = IBase & IRoundGeometry;

  /** Inputs of a rectangular or circular patch role. */
  export type IPatchInput = IRectanglePatchInput | IRoundPatchInput;

  export interface IWayInput extends IBase, IRectangleGeometry {
    readonly height: Measure;
  }

  /** Inputs of one bending load limit. */
  export interface IBearsInput {
    readonly rupture: Bearing["rupture"];
    readonly root: Bearing["root"];
  }

  /**
   * State a site from its frame and geometry.
   *
   * Lengths are in metres. A seat starts at its front edge and reaches toward -Z.
   * An opening starts at the middle of its sill, with +Y up and +Z the way through.
   * Without `depth` its surface is a span along +X; with it, a rectangle of width by depth.
   */
  export function of(input: IInput): Site {
    return declareContactOf(input);
  }

  /** A handhold span along +X with an open turn about +X. */
  export function grip(input: IGripInput): Site {
    return declareContactGrip(input);
  }

  /** A handle span along +X with no open turn. */
  export function handle(input: IHandleInput): Site {
    return declareContactHandle(input);
  }

  /** A sharp working or foothold edge span along +X. */
  export function edge(input: IEdgeInput): Site {
    return declareContactEdge(input);
  }

  /** A ledge span along +X with radius half its thickness. */
  export function ledge(input: ILedgeInput): Site {
    return declareContactLedge(input);
  }

  /** A circular face or thick rim about +Y with an open turn about +Y. */
  export function round(input: IRoundInput): Site {
    return declareContactRound(input);
  }

  /** A rectangular support or contact pad in the XZ plane. */
  export function pad(input: IPadInput): Site {
    return declareContactPad(input);
  }

  /** A seat rectangle starting at its front edge and reaching toward -Z. */
  export function seat(input: ISeatInput): Site {
    return declareContactSeat(input);
  }

  /** A single point at its frame with +Y outward. */
  export function point(input: IBase): Site {
    return declareContactPoint(input);
  }

  /** An opening that spans the sill along +X or forms a rectangle when deep. */
  export function opening(input: IOpeningInput): Site {
    return declareContactOpening(input);
  }

  /** A circular passage at its frame with +Y outward and an open turn about +Y. */
  export function mouth(input: IMouthInput): Site {
    return declareContactMouth(input);
  }

  /** A surface around or above a body with +Y toward the body. */
  export function wear(input: IPatchInput): Site {
    return declareContactWear(input);
  }

  /** A support surface the part stands or lies on, with +Y toward the ground. */
  export function rest(input: IPatchInput): Site {
    return declareContactRest(input);
  }

  /** A surface that supports another thing, with +Y up. */
  export function top(input: IPatchInput): Site {
    return declareContactTop(input);
  }

  /** A bottom surface inside a hollow, with +Y up into the hollow. */
  export function inside(input: IPatchInput): Site {
    return declareContactInside(input);
  }

  /** A working point with +Y beyond the tip. */
  export function tip(input: IBase): Site {
    return declareContactTip(input);
  }

  /** A striking, display or bearing face with +Y outward. */
  export function face(input: IPatchInput): Site {
    return declareContactFace(input);
  }

  /** An attachment point with +Y outward. */
  export function mount(input: IBase): Site {
    return declareContactMount(input);
  }

  /** A bending load limit on a round section fixed at one end. */
  export function bears(input: IBearsInput): Bearing {
    return declareContactBears(input);
  }

  /** A fixed internal passage through a body, carrying width, height and depth. */
  export function way(input: IWayInput): Site {
    return declareContactWay(input);
  }
}
