import type { IAutoMovieSite } from "../entity/IAutoMovieSite";
import type { IAutoMovieExportOptions } from "../export/IAutoMovieExportOptions";
import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentMeasurements,
  IAutoMovieGarmentSection,
  IAutoMovieGarmentStretchFit,
  IAutoMovieGarmentSupport,
} from "../garment";
import type { IAutoMovieRigidTransform } from "../geometry";
import type { IAutoMovieMeshSectionCut } from "../geometry/mesh/IAutoMovieMeshSectionCut";
import type { IAutoMovieTransform } from "../geometry/primitive/IAutoMovieTransform";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type {
  AutoMovieHumanJointName,
  IAutoMovieGarmentWearer,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanConstructionInput,
  IAutoMovieHumanParameters,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSharedSkeleton,
} from "../human";
import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMoviePhysicalProfile,
} from "../physics";
import type { IAutoMoviePhysicalShape } from "../physics/IAutoMoviePhysicalShape";
import type { IAutoMovieRigPose } from "../rig/IAutoMovieRigPose";
import type { IAutoMovieResolvedBone } from "../pose/IAutoMovieResolvedBone";
import type { IAutoMovieRig } from "../rig/IAutoMovieRig";
import type { IAutoMovieRigContents } from "../rig/IAutoMovieRigContents";
import type { IAutoMovieRigEnd } from "../rig/IAutoMovieRigEnd";
import type { IAutoMovieRigJointMotion } from "../rig/IAutoMovieRigJointMotion";
import type { IAutoMovieRigSite } from "../rig/IAutoMovieRigSite";
import type {
  IAutoMovieBodyMeasure,
  IAutoMovieFigureBone,
  IAutoMovieHelperBone,
  IAutoMovieSkeleton,
} from "../skeleton";
import type { IAutoMovieSoftBodySurface } from "../soft";
import type { IAutoMovieAffordance } from "./IAutoMovieAffordance";
import type { IAutoMovieBody } from "./IAutoMovieBody";
import type { IAutoMovieCompiledModel } from "./IAutoMovieCompiledModel";
import type { IAutoMovieHingeResistance } from "./IAutoMovieHingeResistance";
import type { IAutoMovieMesh } from "./IAutoMovieMesh";
import type { IAutoMovieModel } from "./IAutoMovieModel";
import type { IAutoMovieModelEstimate } from "./IAutoMovieModelEstimate";
import type { IAutoMovieModelMissingMeasure } from "./IAutoMovieModelMissingMeasure";
import type { IAutoMovieModelObservation } from "./IAutoMovieModelObservation";
import type { AutoMovieModelMaterial } from "./declaration/AutoMovieModelMaterial";
import type { IAutoMovieModelAnchor } from "./declaration/IAutoMovieModelAnchor";
import type { IAutoMovieModelJoint } from "./declaration/IAutoMovieModelJoint";
import type { IAutoMovieModelRig } from "./declaration/IAutoMovieModelRig";
import type { IAutoMovieModelSubstance } from "./declaration/IAutoMovieModelSubstance";

/**
 * Result types indexed by independent product query.
 *
 * Requesting one never implies computing the others. See Drake's AnchorFrames and Newton's
 * MeshAdjacencyData in newton/_src/geometry/mesh.py.
 */
export interface IAutoMovieModelProducts {
  /** Lossless mapping from authored features to published part and cell ids. */
  readonly features: readonly IAutoMovieModelProducts.IFeature[];

  /** Rigid body projection. A visual-only model has no body. */
  readonly body: IAutoMovieBody | null;

  /** Axis-aligned rest bounds in model metres. */
  readonly restExtent: IAutoMovieModelProducts.IExtent;

  /** Scene projection retaining imported payload and rig references. */
  readonly scene: IAutoMovieModel;

  /** Named contact points and unit outward normals at rest in model space. */
  readonly contacts: readonly IAutoMovieModelProducts.IContact[];

  /** Rest affordances in model space. */
  readonly affordances: readonly IAutoMovieAffordance[];

  /** Named sites in carrying link frames. */
  readonly sites: readonly IAutoMovieSite[];

  /** Root, link bodies and sites of a model with ball joints or a stated root, otherwise null. */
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

  /** Qualified parts welded directly or transitively to the root. */
  readonly fixedParts: readonly string[];

  /** Parent-first joint order shared by all prepared readers. */
  readonly joints: readonly IAutoMovieModelProducts.IJoint[];

  /** All parts moved by each driver, including followers and nested joints. */
  readonly drivenParts: Readonly<Record<string, readonly string[]>>;

  /** Local endpoints. The reader resolves their spans at a pose. */
  readonly lines: IAutoMovieCompiledModel["spans"];

  /** Wind-loaded elastic beams by part. */
  readonly beams: IAutoMovieCompiledModel["stems"];

  /** Neutral observations and rig products. A skeleton needs no skin. */
  readonly anthropometry: IAutoMovieModelProducts.IAnthropometry;
  /** Standing trouser block measurements in metres. */
  readonly tailorMeasurements: IAutoMovieModelProducts.ITailorMeasurements;
  /** Upright calibrated body sections in millimetres. */
  readonly bodySections: IAutoMovieModelProducts.IBodySections;
  readonly measure: IAutoMovieBodyMeasure;
  /** One field of measure, in the same units. Refuse absent evidence for that field. */
  readonly bodyMeasure: number;
  readonly skeleton: IAutoMovieHumanSharedSkeleton;
  /** Bind anatomical modules to a canonical motion rig without requiring a physical profile. */
  readonly humanoid: IAutoMovieModelProducts.IHumanoid;
  /** Resolve one measured material frame without a drive profile. */
  readonly site: IAutoMovieModelProducts.ISite;
  /** Complete neutral mass and collision geometry for motion audits. */
  readonly humanSegments: IAutoMovieModelProducts.IHumanSegments;
  readonly polygon: IAutoMovieModel;
  /** Measured bind geometry in the frame of the skeleton, independent of clinical ranges. */
  readonly polygonBind: readonly IAutoMovieFigureBone[];
  /** The parts of the polygon figure in the T-pose, each with the link of the rig that carries it. */
  readonly polygonModules: readonly IAutoMovieModelProducts.IPolygonModule[];
  /** Resolve the neutral subject and construction before starting a skin worker. */
  readonly skinPreparation: IAutoMovieModelProducts.ISkinPreparation;
  /** Neutral binding independent of surface choices and garments. */
  readonly skin: IAutoMovieModelProducts.ISkin;
  /** Pigmentation, skin finish, irises, scalp hair, brows and lashes. */
  readonly appearance: IAutoMovieModelProducts.IAppearance;

  /** Neutral fit in layer order. Time-dependent drape belongs to motion. */
  readonly wearer: Omit<IAutoMovieGarmentWearer, "accepts">;
  /** The wearer's drawn skin with what carries it through every pose. Refuse a wearer without bones. */
  readonly wearerSkin: IAutoMovieModelProducts.IWearerSkin;
  /** Measure the neutral surface before cutting any layer. Refuse missing landmarks. */
  readonly garmentMeasurements: IAutoMovieGarmentMeasurements;
  readonly section: IAutoMovieGarmentSection;
  readonly cut: IAutoMovieGarmentCut;
  readonly layers: readonly IAutoMovieModelProducts.ILayer[];
  /** Bind neutral topology once. Measure coverage on the exact posed draw buffers. */
  readonly fit: IAutoMovieGarmentStretchFit;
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
  /** What lies in one room, by the share that is full. */
  export interface IFill extends Pick<IAutoMovieRigContents, "share" | "channels"> {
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
  export interface IStatedRig extends Omit<IAutoMovieModelRig, "ends" | "root" | "sites"> {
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

  export interface IBodySections {
    readonly floor: number;
    readonly crown: number;
    /**
     * Cut at millimetres above the floor. Select trunk triangles only when requested.
     * The farthest crossings are read along the unit `directions`, each along `+Z` and
     * `+X`; none when omitted. The outer boundaries close gaps up to `bridge`
     * millimetres, only meeting ends when omitted.
     */
    cut(
      height: number,
      selected: boolean,
      directions?: readonly (readonly [number, number])[],
      bridge?: number,
    ): IAutoMovieMeshSectionCut;
  }

  export interface ITailorMeasurements {
    readonly waist: number;
    readonly waistHeight: number;
    readonly hip: number;
    readonly waistToSeat: number;
    readonly crotchFront: number;
    readonly crotchBack: number;
    readonly glutealFurrow: number;
    readonly inseam: number;
    readonly thigh: number;
    readonly knee: number;
    readonly kneeHeight: number;
    readonly heel: number;
  }

  /**
   * Each physical carrier has measured geometry and an observed mass, or the
   * mass that a prior gives it. Warnings name parts that were not weighed,
   * duplicate or unknown carriers and conflicting totals. Without any weight
   * the product has no value, and the finding names the missing weight.
   * Record measurement sources and the uniform density assumption
   * used for each carrier's local centre and inertia in provenance.
   */
  export interface IHumanSegments extends IAutoMoviePhysicalProfile {}

  /**
   * A rigid surface of the body and the link that carries it. The frames of the links lie along the
   * axes of the model in the T-pose. So a point in the frame of its link is the point less the place
   * of the joint `carrier`, and the frame of that link places it in any pose.
   */
  export interface IPolygonModule {
    readonly bone: AutoMovieHumanJointName;
    readonly carrier: string;
    /** The xyz triples of the T-pose in metres, +X to the left, +Y up and +Z ahead. */
    readonly positions: readonly number[];
    /** Outward triangles in the same basis, three zero-based indices per face. */
    readonly indices: readonly number[];
  }

  /** Oriented material site in the carrying bone's rest frame. */
  export interface ISite {
    /** The bone that carries the site. */
    readonly bone: string;

    /** Place from the joint of that bone, in its frame at rest, metres. */
    readonly point: IAutoMovieVector3;

    /** Outward unit normal in the frame of the bone at rest. */
    readonly normal: IAutoMovieVector3;

    /**
     * Radius about the point that still belongs to the site, metres. Absent, the site
     * is the point alone.
     */
    readonly radius?: number;

    /** Unit tangent along local +Z with the outward normal along local +Y. */
    readonly forward: IAutoMovieVector3;
  }

  /** Canonical T-pose with one carrier for each retained anatomical joint. */
  export interface IHumanoid {
    /** The motion and exchange skeleton in model metres. */
    readonly skeleton: IAutoMovieSkeleton;
    /** Parent-first joints including those without their own canonical bone. */
    readonly joints: readonly IAutoMovieModelProducts.IAnatomicalJoint[];
  }

  /** One anatomical joint at rest on the bone that carries it. */
  export interface IAnatomicalJoint {
    readonly bone: AutoMovieHumanJointName;
    readonly parent: AutoMovieHumanJointName | null;
    /** The bone that carries this joint rigidly. */
    readonly carrier: string;
    /** Joint centre in model metres. */
    readonly position: readonly [number, number, number];
    /** Tip of a bone without children in model metres, otherwise `null`. */
    readonly tip: readonly [number, number, number] | null;
  }

  /** Detached neutral inputs for constructing one skin in another process. */
  export interface ISkinPreparation {
    /**
     * Identity of the resolved subject, skeleton, bind stations, construction and producer version.
     *
     * @pattern ^sha256:[0-9a-f]{64}$
     */
    readonly identity: string;
    /** Observed and resolved measurements only. Leave unmeasured channels absent. */
    readonly parameters: IAutoMovieHumanParameters;
    /** Shared T-pose used by both drawings. */
    readonly skeleton: IAutoMovieHumanSharedSkeleton;
    /**
     * Native bind stations in canonical metres, when registered.
     *
     * Use the supplied observations when present. Otherwise use the shared
     * Human calibration for admitted parameters. Match stations to the T-pose
     * by path and joint identity and refuse missing correspondences.
     */
    readonly bind?: readonly IAutoMovieHumanSharedSkeleton.ILine[];
    readonly construction: Omit<IAutoMovieHumanConstructionInput, "location" | "id" | "type" | "human">;
  }

  /** Completed skin archive owned by the recipient. */
  export interface ISkinArchive {
    /**
     * Verified preparation identity.
     *
     * @pattern ^sha256:[0-9a-f]{64}$
     */
    readonly identity: string;
    readonly archive: Uint8Array<ArrayBuffer>;
  }

  export type IAnthropometry = {
    readonly [Name in keyof IAutoMovieHumanBodyMeasures]:
      | IAutoMovieModelObservation<IAutoMovieHumanBodyMeasures[Name]>
      | IAutoMovieModelEstimate<IAutoMovieHumanBodyMeasures[Name]>
      | IAutoMovieModelMissingMeasure;
  };

  /**
   * One anatomical rig, with a separate bind per shape and detail.
   *
   * Draw `model` with its own skeleton and mesh palettes. For anatomical
   * binding, read `bodyMesh` with `joints` and the shared `skeleton`. Several
   * measured toe pivots can follow the same motion channel in the drawing.
   * Keep each mesh's bone indices paired with its own palette.
   *
   * Coordinate and contact products must be explicitly available for their respective reads.
   */
  export interface ISkin extends Pick<IAutoMovieHumanPreparedSkin,
    "model" | "bodyMesh" | "eyeMeshes" | "mouthMeshes" | "constructionDiagnostics" | "pieceDiagnostics"
  > {
    readonly skeleton: IAutoMovieHumanSharedSkeleton;
    readonly bind: string;
    /** One inverse bind per entry of `bodyMesh.skin.joints`, in palette order. */
    readonly joints: readonly IAutoMovieModelProducts.IBindJoint[];
    /** Every render row has one physical source. Never weld by proximity. */
    readonly meshes: readonly IAutoMovieModelProducts.IBindMesh[];
    readonly coordinates: Pick<IAutoMovieHumanPreparedSkin, "coordinate" | "locate"> | null;
  }

  /**
   * Apply the authored appearance and pigmentation to the registered skin.
   * Omitted choices retain the neutral drawing. Resolve the material charts
   * needed for attachment even for draw detail. Underwear and other garments
   * belong to the separate dressing.
   */
  export interface IAppearance {
    /** Self-contained drawing with its own material and image references. */
    readonly model: IAutoMovieModel;
    /** Qualities the drawing cannot carry. Reporting a loss grants no export permission. */
    readonly losses: readonly IAutoMovieModelProducts.IAppearanceLoss[];
  }

  /** One authored quality changed in the drawing before export. */
  export interface IAppearanceLoss {
    /** Identifier of the affected model part. */
    readonly part: string;
    readonly feature: IAutoMovieExportOptions.IGrant["feature"];
    readonly loss: IAutoMovieExportOptions.IGrant["loss"];
    /** Whether the difference appears at rest or only in motion. */
    readonly profile: "rest" | "motion";
    readonly reason: string;
  }

  /** A skin that bears clothes while its wearer moves. */
  export interface IWearerSkin {
    /** The drawn skin with its weights, in neutral wearer metres. */
    readonly mesh: IAutoMovieMesh;
    /** Frames of the bones that the weights are bound to. */
    readonly rest: readonly IAutoMovieResolvedBone[];
    readonly helpers: readonly IAutoMovieHelperBone[];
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

  /** A forest joint, following Drake multibody/topology/spanning_forest.cc. */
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

  /** Keep whole turns as in build123d src/build123d/joints.py:848–878. */
  export interface IAxis {
    /** Coordinate name within this joint. */
    readonly channel: string;
    /** Unit vector in joint-local rest coordinates. */
    readonly direction: IAutoMovieVector3;
    /** Linear translation or positive right-handed angle. */
    readonly unit: "m" | "deg";
    /** Inclusive travel in the stated unit, null only for free rotation. */
    readonly range: readonly [number, number] | null;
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

  export interface IBindJoint {
    /** Joint addressed by this skin palette entry. */
    readonly joint: string;
    /**
     * Anatomical pivot on the shared skeleton. Preserve its measured offset
     * when several pivots follow one motion channel, as the toes do.
     */
    readonly pivot: AutoMovieHumanJointName;
    /**
     * Map a point in the bound mesh's model space to this joint's local
     * space, in metres. Invert the joint-to-model transform at binding,
     * before pose, scene placement or display reflection.
     */
    readonly inverseBind: IAutoMovieRigidTransform;
  }

  /** Correspondence for one bound mesh before appearance splits its texture seams. */
  export interface IBindMesh {
    readonly mesh: string;
    readonly part: string;
    /** Construction row for each surviving render vertex, in render order. */
    readonly rows: readonly number[];
    /**
     * Construction row of the first surviving vertex for each physical point,
     * aligned with rows. Explicit aliases share a source domain and id even
     * when their table indices differ. Keep an unlabelled row distinct in
     * this binding, including when two surfaces touch.
     */
    readonly physicalVertices: readonly number[];
    readonly corrections: readonly string[];
  }
}
