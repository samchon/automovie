import type { IAutoMovieSite } from "../entity/IAutoMovieSite";
import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentMeasurements,
  IAutoMovieGarmentSection,
  IAutoMovieGarmentStretchFit,
  IAutoMovieGarmentSupport,
} from "../garment";
import type { IAutoMovieRigidTransform } from "../geometry";
import type { IAutoMovieTransform } from "../geometry/primitive/IAutoMovieTransform";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieGarmentWearer } from "../human";
import type { IAutoMovieHumanProducts } from "../human/IAutoMovieHumanProducts";
import type { IAutoMoviePartFrame } from "../part-model/IAutoMoviePartFrame";
import type { IAutoMovieCombinePhysicalMassProperties } from "../physics";
import type { IAutoMoviePhysicalShape } from "../physics/IAutoMoviePhysicalShape";
import type { IAutoMovieResolvedBone } from "../pose/IAutoMovieResolvedBone";
import type { IAutoMovieRig } from "../rig/IAutoMovieRig";
import type { IAutoMovieRigContents } from "../rig/IAutoMovieRigContents";
import type { IAutoMovieRigEnd } from "../rig/IAutoMovieRigEnd";
import type { IAutoMovieRigForm } from "../rig/IAutoMovieRigForm";
import type { IAutoMovieRigJointMotion } from "../rig/IAutoMovieRigJointMotion";
import type { IAutoMovieRigPose } from "../rig/IAutoMovieRigPose";
import type { IAutoMovieRigSite } from "../rig/IAutoMovieRigSite";
import type { IAutoMovieSoftBodySurface } from "../soft";
import type { IAutoMovieBody } from "./IAutoMovieBody";
import type { IAutoMovieCompiledModel } from "./IAutoMovieCompiledModel";
import type { IAutoMovieHingeResistance } from "./IAutoMovieHingeResistance";
import type { IAutoMovieMesh } from "./IAutoMovieMesh";
import type { IAutoMovieModel } from "./IAutoMovieModel";
import type { IAutoMovieModelFit } from "./IAutoMovieModelFit";
import type { IAutoMovieModelPlace } from "./IAutoMovieModelPlace";
import type { AutoMovieModelMaterial } from "./declaration/AutoMovieModelMaterial";
import type { IAutoMovieModelAnchor } from "./declaration/IAutoMovieModelAnchor";
import type { IAutoMovieModelJoint } from "./declaration/IAutoMovieModelJoint";
import type { IAutoMovieModelRelation } from "./declaration/IAutoMovieModelRelation";
import type { IAutoMovieModelRig } from "./declaration/IAutoMovieModelRig";
import type { IAutoMovieModelSubstance } from "./declaration/IAutoMovieModelSubstance";

/**
 * Open registry of result types indexed by independent product query.
 *
 * A generator package adds its own products here by module augmentation alongside
 * `IAutoMovieGeneratorInputs` and `IAutoMovieModelProductSubjects`, without editing
 * `@automovie/interface`. Requesting one product never implies computing the others.
 *
 *     declare module "@automovie/interface" {
 *       interface IAutoMovieModelProducts {
 *         readonly gaitProfile: IGaitProfile;
 *       }
 *       interface IAutoMovieModelProductSubjects {
 *         readonly gaitProfile: "horse";
 *       }
 *     }
 */
export interface IAutoMovieModelProducts extends IAutoMovieHumanProducts {
  /**
   * Bound relations in occurrence and declaration order. Findings identify
   * missed or unavailable samples. Samples give no interval proof.
   */
  readonly relations: readonly IAutoMovieModelRelation[];

  /** Resolved allowances in the same order, with overlap findings at the sampled poses. */
  readonly fits: readonly IAutoMovieModelFit[];

  /** Lossless mapping from authored features to published part and cell ids. */
  readonly features: readonly IAutoMovieModelProducts.IFeature[];

  /** Rigid body projection. A visual-only model has no body. */
  readonly body: IAutoMovieBody | null;

  /** Axis-aligned rest bounds in model metres. */
  readonly restExtent: IAutoMovieModelProducts.IExtent;

  /**
   * Scene projection retaining imported payload and rig references.
   * A part model appends hinges and sliders to its sites, renaming joints
   * on collision. Travel and reverse measure motion from home. Request
   * `poseAffordances: "scene"` on a prepared pose for these ids and order.
   */
  readonly scene: IAutoMovieModel;

  /** Named contact points and unit outward normals at rest in model space. */
  readonly contacts: readonly IAutoMovieModelProducts.IContact[];

  /** Rolling contact surfaces by public band name in the assembled part model. */
  readonly rollingBands: Readonly<Record<string, IAutoMovieModelProducts.IRollingBand>>;

  /** Sets of parts that a hit can break off, empty for an intact model. */
  readonly fractures: IAutoMovieCompiledModel["fractures"];

  /** Rest affordances in model space. A part model lists only sites here. */
  readonly affordances: readonly IAutoMovieModelPlace[];

  /** Named sites in carrying link frames. */
  readonly sites: readonly IAutoMovieSite[];

  /**
   * Root, link bodies and sites for a declaration with ball joints or a
   * stated root. A part model always returns null.
   */
  readonly entity: IAutoMovieCompiledModel["entity"];

  /** Link frames in model metres at rest, or null without an entity. */
  readonly restLinks: Readonly<Record<string, IAutoMovieRigidTransform>> | null;

  /**
   * The whole rig of a figure, made by the package that generates the figure. Every
   * other model refuses it, because its rig follows from its parts and `statedRig`.
   */
  readonly rig: Omit<IAutoMovieRig, "location">;

  /** What the declaration states for its rig, or null when it states nothing. */
  readonly statedRig: IAutoMovieModelProducts.IStatedRig | null;

  /** Fixed groups included. Null for a drawing without mass. */
  readonly properties: IAutoMovieCompiledModel["properties"];

  /** Kilograms by qualified part id. */
  readonly masses: IAutoMovieCompiledModel["masses"];

  /**
   * Mass, centre and principal inertia of each part in the model's own frame at rest,
   * by qualified part id. A part without mass has no entry.
   */
  readonly moments: Readonly<Record<string, IAutoMovieCombinePhysicalMassProperties.IPart>>;

  /**
   * Qualified ids of the parts that have matter but neither mass nor density. A part that
   * is only drawn and a line are none.
   */
  readonly unweighed: readonly string[];

  /**
   * What lies in each room whose contents have a density, in the model's own frame at
   * rest. No mass of the model holds it.
   */
  readonly fills: readonly IAutoMovieModelProducts.IFill[];

  /** Part-local collision hulls, indexed by qualified part id. */
  readonly convexCells: IAutoMovieCompiledModel["cells"];

  /**
   * Rest solids by physical part. Empty for a visual-only model.
   * For a Human, map each physical rig carrier to its bone-local query
   * shapes. Include articulated digits. Require no mass or drive evidence.
   */
  readonly solids: Readonly<Record<string, readonly IAutoMoviePhysicalShape[]>>;

  /**
   * Solids that a channel changes, by the link that carries them. `solids` holds them at
   * rest, and a prepared reader takes them at the value that its state gives the channel.
   */
  readonly forms: readonly IAutoMovieModelProducts.IForm[];

  /** Qualified parts welded directly or transitively to the root. */
  readonly fixedParts: readonly string[];

  /**
   * Parent-first joints shared by all prepared readers. Use these ids for
   * state commands and the axis ranges for absolute coordinate limits.
   */
  readonly joints: readonly IAutoMovieModelProducts.IJoint[];

  /**
   * How many coordinates of each joint a pose may choose, by joint. One that follows others
   * has none. What `statedRig` couples or closes to a loop takes further ones away.
   */
  readonly freedoms: Readonly<Record<string, number>>;

  /** All parts moved by each driver, including followers and nested joints. */
  readonly drivenParts: Readonly<Record<string, readonly string[]>>;

  /** Local endpoints. The reader resolves their spans at a pose. */
  readonly lines: IAutoMovieCompiledModel["spans"];

  /** Compiled drawn-only webs anchored to moving links. The reader evaluates posed web meshes on demand (#8841). */
  readonly webs: readonly IAutoMovieCompiledModel.IWeb[];

  /** Wind-loaded elastic beams by part. */
  readonly beams: IAutoMovieCompiledModel["stems"];

  /** Carrier surface and landmarks at the requested stance, in the same frame. */
  readonly wearer: IAutoMovieModelProducts.IWearer;
  /** Weighted skin. A missing rig produces a finding and no skin binding. */
  readonly wearerSkin: IAutoMovieModelProducts.IWearerSkin;
  /** Measure the neutral surface before cutting any layer. Report missing landmarks. */
  readonly garmentMeasurements: IAutoMovieGarmentMeasurements;
  readonly section: IAutoMovieGarmentSection;
  readonly cut: IAutoMovieGarmentCut;
  /** Neutral fit in layer order. Time-dependent drape belongs to motion. */
  readonly layers: readonly IAutoMovieModelProducts.ILayer[];
  /** Bind neutral topology once. Measure coverage on the exact posed draw buffers. */
  readonly fit: IAutoMovieGarmentStretchFit;
  /**
   * Neutral layers, assembled scene and pose reader from one dressing request.
   * The three projections agree with separate reads of the same declaration.
   * Use the ordered cuts to map the reader's draw rows onto physical points.
   * A failed projection leaves no joint result. Read each separately for partial output.
   */
  readonly fittedLayers: Pick<IAutoMovieModelProducts, "layers" | "scene" | "fit">;
  /** Posed draw copy and per-layer coverage before any renderer-specific upload. */
  readonly dressed: IAutoMovieModelProducts.IDressed;

  /** Physical material at the requested part. */
  readonly surface: AutoMovieModelMaterial;

  /**
   * Record of each material that the parts name, by its identifier. One that the model
   * states itself comes before a common one.
   */
  readonly substances: Readonly<Record<string, IAutoMovieModelSubstance>>;

  /**
   * Friction pairs that a part measured itself, by qualified part id. They come before
   * those of its material.
   */
  readonly frictions: IAutoMovieCompiledModel["frictions"];

  /** How each yielding part gives way, by qualified part id. Empty for a rigid model. */
  readonly yields: IAutoMovieCompiledModel["yields"];

  /**
   * Dimensionless coefficients for the requested material pair. The part's own
   * measured pair comes before the one its material states. A pair that nobody
   * measured gets the mean of what each material has against itself, or that of
   * the one that states it, and a warning says so.
   */
  readonly friction: IAutoMovieModelProducts.IFriction;

  /** Inertia in kg m² about the requested line. */
  readonly moment: number;

  /** Inertia in kg m² about the requested joint axis. */
  readonly jointMoment: number;

  /** Rest inertia and friction torque at the requested pull site. */
  readonly jointResistance: IAutoMovieHingeResistance;

  /** Resolved values in the units recorded by provenance. */
  readonly dimensions: IAutoMovieCompiledModel["dimensions"];

  /** Sources of dimension choices and declared units. */
  readonly provenance: IAutoMovieCompiledModel["provenance"];

  /** Sound class on impact. Absence means unspecified. */
  readonly acoustic: IAutoMovieCompiledModel["acoustic"];

  /** Normal coefficient, null when unknown. */
  readonly restitution: IAutoMovieCompiledModel["restitution"];

  /** Declared flight properties, null when absent. */
  readonly drag: IAutoMovieCompiledModel["drag"];

  /** Declared impact outcome, null when absent. */
  readonly outcome: IAutoMovieCompiledModel["contact"];
}

export namespace IAutoMovieModelProducts {
  /** Validated rolling contact band transformed into its turning link frame. */
  export interface IRollingBand {
    /** Link identifier carrying the band surface. */
    readonly link: string;

    /** Internal hinge joint identifier turning the band. */
    readonly joint: string;

    /** Band port frame in its owning link's local coordinates. */
    readonly frame: IAutoMovieTransform;

    /** Tuple-encoded band port frame in its owning link's local coordinates. */
    readonly partFrame: IAutoMoviePartFrame;

    /** Unit band axis vector (`+Y` of band port) in its owning link's local coordinates. */
    readonly axisInLink: IAutoMovieVector3;

    /** Band port frame in the turning joint's local coordinates. */
    readonly jointFrame: IAutoMovieTransform;

    /** Band port frame in model rest coordinates. */
    readonly restFrame: IAutoMovieTransform;

    /** Effective rolling radius in metres. */
    readonly radius: number;

    /** Ordered `[low, high]` axial offsets in metres along band port `+Y`. */
    readonly interval: readonly [number, number];

    /** Midpoint offset `(low + high) / 2` in metres along band port `+Y`. */
    readonly centerOffset: number;

    /** Axial band width `high - low` in metres. */
    readonly width: number;

    /** Center of the band in the turning joint's frame. */
    readonly centerInJoint: IAutoMovieVector3;

    /** Material identifier of the rolling face. */
    readonly material: string;

    /** Maximum permitted perpendicular axis separation in metres. */
    readonly coaxialGap: number;

    /** Maximum permitted directed angular separation in degrees. */
    readonly coaxialAngle: number;

    /** Measured perpendicular axis separation over `interval` in metres. */
    readonly measuredGap: number;

    /** Measured directed angular separation in degrees. */
    readonly measuredAngle: number;

    /** Stable occurrence path owning the band surface. */
    readonly occurrence: readonly string[];
  }

  /** The changing solids of one leaf on the link that carries it. */
  export interface IForm {
    /** Id of the link. */
    readonly link: string;

    /** The solids by the value of their channel, in the frame of the link. */
    readonly form: IAutoMovieRigForm;
  }

  /** What lies in one room, by the share that is full. */
  export interface IFill extends Pick<
    IAutoMovieRigContents,
    "share" | "channels"
  > {
    /** Qualified id of the part that is the room. */
    readonly part: string;

    /** The contents at some shares, rising from 0 to 1. */
    readonly rows: readonly IAutoMovieModelProducts.IFillRow[];
  }

  /** The contents of a room at one share. */
  export interface IFillRow extends Pick<IAutoMovieRigContents.IRow, "share"> {
    /** Their mass, centre and principal inertia. */
    readonly mass: IAutoMovieCombinePhysicalMassProperties.IPart;
  }

  /** The stated part of a rig, with each site and each bend already in the frame of its link. */
  export interface IStatedRig extends Omit<
    IAutoMovieModelRig,
    "couplings" | "ends" | "root" | "sites"
  > {
    /** The couplings, with each mechanism as the table or the sum that was measured. */
    readonly couplings?: IAutoMovieRig["couplings"];
    readonly sites?: readonly IAutoMovieModelProducts.IStatedSite[];
    readonly ends?: readonly IAutoMovieModelProducts.IStatedEnd[];
  }

  /**
   * A stated site on what carries it. Without a surface it has the face that the solids of
   * its link have in its plane.
   */
  export interface IStatedSite
    extends
      Omit<IAutoMovieRigSite, "surface">,
      Partial<Pick<IAutoMovieRigSite, "surface">> {}

  /** A stated end whose rest place may be left out. */
  export interface IStatedEnd
    extends
      Omit<IAutoMovieRigEnd, "rest">,
      Partial<Pick<IAutoMovieRigEnd, "rest">> {}

  /** Surface shared by measuring, fitting and placement. */
  export interface IWearer extends Omit<IAutoMovieGarmentWearer, "accepts"> {
    /** Source vertex subset for placement and coverage. Omit for all, empty for none. */
    readonly vertices?: readonly number[];
    /** Id of the carrying mesh, when available independently of the drawing. */
    readonly skin?: string;
    /** Matching scene on demand. Omitted when unrequested or unavailable with a finding. */
    readonly drawing?: IWearerDrawing;
  }

  /** Drawing containing the selected surface in the same vertex order. */
  export interface IWearerDrawing {
    readonly model: IAutoMovieModel;
    /** Id of the carrying part in this drawing. */
    readonly skin: string;
  }

  /** A skin that bears clothes while its wearer moves. */
  export interface IWearerSkin {
    /** The drawn skin with its weights, in neutral wearer metres. */
    readonly mesh: IAutoMovieMesh;
    /** Frames of the links that the weights are bound to. */
    readonly rest: readonly IAutoMovieResolvedBone[];
    /** The same bones in the same skin, in the axes that a posed body turns them by. */
    readonly frames: Readonly<Partial<Record<string, IAutoMovieRigidTransform>>>;
    /** Vertices of `mesh` that draw it more coarsely, in rising order. */
    readonly vertices: readonly number[];
    /** Outward faces of that drawing, three entries of `vertices` per face. */
    readonly indices: readonly number[];
    /** Metres that the coarser drawing may leave the skin by. */
    readonly deviation: number;
  }

  export interface ILayer {
    readonly id: string;
    /**
     * Layer origin in neutral wearer metres after resolving its landmark and
     * offset, and the level of its held opening.
     */
    readonly origin: IAutoMovieVector3;
    /** The material and the fit the layer was authored with. */
    readonly support: Pick<IAutoMovieGarmentSupport, "fabric" | "clearance" | "stretch" | "fastened">;
    /** The dressing's stance, the pose that `surface` was fitted in. Empty at bind rest. */
    readonly stance: readonly IAutoMovieRigPose.IValue[];
    readonly cut: IAutoMovieGarmentCut;
    readonly surface: IAutoMovieSoftBodySurface;
  }

  /** A rest contact on a named surface. */
  export interface IContact {
    /** Qualified contact id. */
    readonly id: string;
    /** Qualified carrying part. */
    readonly part: string;
    /** Position in model metres. */
    readonly point: IAutoMovieVector3;
    /** Outward unit direction in model coordinates. */
    readonly normal: IAutoMovieVector3;
  }

  /** One joint in the model's spanning-forest kinematics tree. */
  export interface IJoint {
    /** Qualified joint id. */
    readonly id: string;
    /** Preceding joint, or null at the model root. */
    readonly parent: string | null;
    /** Original mechanism. */
    readonly kind: IAutoMovieModelJoint["kind"];
    /** Joint to parent at rest, metres and unit scale. */
    readonly rest: IAutoMovieTransform;
    /** Ordered motion coordinates. */
    readonly axes: readonly IAutoMovieModelProducts.IAxis[];
    /**
     * The freedom as a rig from outside states it, which its staged rig takes over.
     * Absent, `axes` say everything.
     */
    readonly motion?: IAutoMovieRigJointMotion;
    /** Rigidly attached parts, excluding child joints. */
    readonly parts: readonly string[];
  }

  /** One motion axis of a joint, preserving multi-turn angular ranges. */
  export interface IAxis {
    /** Coordinate name within this joint. */
    readonly channel: string;
    /** Unit vector in joint-local rest coordinates. */
    readonly direction: IAutoMovieVector3;
    /** Linear translation or positive right-handed angle. */
    readonly unit: "m" | "deg";
    /** Inclusive travel in the stated unit, null only for free rotation. */
    readonly range: readonly [number, number] | null;
    /** Coordinate at which the model stands at rest, in `unit`. Absent, 0. */
    readonly home?: number;
  }

  export interface IFeature {
    readonly source: IAutoMovieModelAnchor.IPart;
    readonly partId: string;
    readonly cells: readonly number[];
    readonly frame: IAutoMovieTransform;
  }

  export interface IExtent {
    readonly min: IAutoMovieVector3;
    readonly max: IAutoMovieVector3;
  }

  export interface ICoverage {
    readonly mesh: string;
    readonly triangle: number;
    readonly layers: readonly string[];
  }

  export interface IDressed {
    readonly body: readonly IAutoMovieMesh[];
    readonly layers: readonly IAutoMovieModelProducts.ILayer[];
    /** Square metres per requested region. Null when unchecked. Only a passing report certifies coverage. */
    readonly report: IAutoMovieGarmentStretchFit.IReport | null;
    readonly coverage: readonly IAutoMovieModelProducts.ICoverage[];
  }

  export interface IFriction {
    readonly static: number;
    readonly kinetic: number;
    readonly source: string;
  }

  // The products of a person under the names that they have among the products of any model.
  export type IBodySections = IAutoMovieHumanProducts.IBodySections;
  export type ITailorMeasurements = IAutoMovieHumanProducts.ITailorMeasurements;
  export type IPolygonModule = IAutoMovieHumanProducts.IPolygonModule;
  export type ISite = IAutoMovieHumanProducts.ISite;
  export type IHumanoid = IAutoMovieHumanProducts.IHumanoid;
  export type IAnatomicalJoint = IAutoMovieHumanProducts.IAnatomicalJoint;
  export type ISkinPreparation = IAutoMovieHumanProducts.ISkinPreparation;
  export type ISkinArchive = IAutoMovieHumanProducts.ISkinArchive;
  export type IAnthropometry = IAutoMovieHumanProducts.IAnthropometry;
  export type ISkin = IAutoMovieHumanProducts.ISkin;
  export type IAppearance = IAutoMovieHumanProducts.IAppearance;
  export type IAppearanceLoss = IAutoMovieHumanProducts.IAppearanceLoss;
  export type IBindJoint = IAutoMovieHumanProducts.IBindJoint;
  export type IBindMesh = IAutoMovieHumanProducts.IBindMesh;
}
