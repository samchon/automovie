import type { IAutoMovieCompilerModelProvider } from "../compiler/IAutoMovieCompilerModelProvider";
import type { IAutoMovieExportOptions } from "../export/IAutoMovieExportOptions";
import type { IAutoMovieMeshSectionCut } from "../geometry/mesh/IAutoMovieMeshSectionCut";
import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieModel } from "../model/IAutoMovieModel";
import type { IAutoMovieModelEstimate } from "../model/IAutoMovieModelEstimate";
import type { IAutoMovieModelMissingMeasure } from "../model/IAutoMovieModelMissingMeasure";
import type { IAutoMovieModelObservation } from "../model/IAutoMovieModelObservation";
import type { IAutoMovieFigureBone } from "../skeleton/IAutoMovieFigureBone";
import type { IAutoMovieHumanBranch } from "./IAutoMovieHumanBranch";
import type { IAutoMovieHumanConstructionInput } from "./IAutoMovieHumanConstructionInput";
import type { IAutoMovieHumanSharedSkeleton } from "./IAutoMovieHumanSharedSkeleton";
import type { IAutoMovieBodyMeasure } from "./anthropometry/IAutoMovieBodyMeasure";
import type { IAutoMovieHumanBodyMeasures } from "./anthropometry/IAutoMovieHumanBodyMeasures";
import type { AutoMovieHumanJointName } from "./construction/AutoMovieHumanJointName";
import type { IAutoMovieHumanParameters } from "./parameters/IAutoMovieHumanParameters";
import type { IAutoMovieHumanPreparedSkin } from "./skin/IAutoMovieHumanPreparedSkin";

/**
 * Products that only the generator of a person gives, each asked for by its own name.
 *
 * They stand among the products of a model, because several packages read them there. A model
 * without such a generator refuses them.
 */
export interface IAutoMovieHumanProducts {
  /** Neutral observations and rig products. A rig needs no skin. */
  readonly anthropometry: IAutoMovieHumanProducts.IAnthropometry;
  /** Standing trouser block measurements in metres. */
  readonly tailorMeasurements: IAutoMovieHumanProducts.ITailorMeasurements;
  /** Upright calibrated body sections in millimetres. */
  readonly bodySections: IAutoMovieHumanProducts.IBodySections;
  readonly measure: IAutoMovieBodyMeasure;
  /** One field of measure, in the same units. Refuse absent evidence for that field. */
  readonly bodyMeasure: number;
  readonly skeleton: IAutoMovieHumanSharedSkeleton;
  /** Bind anatomical modules to a canonical motion rig without requiring a physical profile. */
  readonly humanoid: IAutoMovieHumanProducts.IHumanoid;
  /** Resolve one measured material frame without a drive profile. */
  readonly site: IAutoMovieHumanProducts.ISite;
  readonly polygon: IAutoMovieModel;
  /** Measured bind geometry in the frame of the T-pose, independent of the ranges of the joints. */
  readonly polygonBind: readonly IAutoMovieFigureBone[];
  /** The parts of the polygon figure in the T-pose, each with the link of the rig that carries it. */
  readonly polygonModules: readonly IAutoMovieHumanProducts.IPolygonModule[];
  /** Resolve the neutral subject and construction before starting a skin worker. */
  readonly skinPreparation: IAutoMovieHumanProducts.ISkinPreparation;
  /** Neutral binding independent of surface choices and garments. */
  readonly skin: IAutoMovieHumanProducts.ISkin;
  /** Pigmentation, skin finish, irises, scalp hair, brows and lashes. */
  readonly appearance: IAutoMovieHumanProducts.IAppearance;
}

export namespace IAutoMovieHumanProducts {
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
   * A rigid surface and the link that carries it. Apply the inverse T-pose
   * frame of the carrier before its posed frame. An attachment may have a
   * rotated carrier, and several surfaces may share it.
   */
  export interface IPolygonModule {
    /** The emitted part id, including the surface name on a compound link. */
    readonly bone: string;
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
    /** The joints that move, parents first, each with its frame in its parent. */
    readonly bones: readonly IAutoMovieCompilerModelProvider.IBone[];
    /** Parent-first joints including those without their own canonical bone. */
    readonly joints: readonly IAutoMovieHumanProducts.IAnatomicalJoint[];
    /** Additional rigid groups at the T-pose, in the order of their carriers. */
    readonly attachments?: readonly IAutoMovieHumanProducts.IPolygonAttachment[];
  }

  /** One extra carrier, with its local drawing and its complete rest frame. */
  export interface IPolygonAttachment {
    /** Names a bone in `humanoid.bones`. */
    readonly bone: string;
    /** Carrier to model in the T-pose, including any parent rotations. */
    readonly frame: IAutoMovieRigidTransform;
    /** A drawing without a physical surface. */
    readonly decorative: boolean;
    /** Outward triangles in carrier-local metres, with both sides visible on open sheets. */
    readonly surfaces: readonly {
      readonly id: string;
      readonly positions: readonly number[];
      readonly indices: readonly number[];
      readonly closed: boolean;
    }[];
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
    /** Admitted separately bound parts in parent order. Absent on the original skin. */
    readonly branches?: readonly IAutoMovieHumanBranch[];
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
    readonly construction: Required<Omit<IAutoMovieHumanConstructionInput, "location" | "id" | "type" | "human">>;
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
    readonly [Name in keyof Required<IAutoMovieHumanBodyMeasures>]:
      | IAutoMovieModelObservation<Required<IAutoMovieHumanBodyMeasures>[Name]>
      | IAutoMovieModelEstimate<Required<IAutoMovieHumanBodyMeasures>[Name]>
      | IAutoMovieModelMissingMeasure;
  };

  /**
   * One anatomical rig, with a separate bind per shape and detail.
   *
   * Draw `model` with its own rig and mesh palettes. For anatomical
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
    readonly joints: readonly IAutoMovieHumanProducts.IBindJoint[];
    /** Every render row has one physical source. Never weld by proximity. */
    readonly meshes: readonly IAutoMovieHumanProducts.IBindMesh[];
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
    readonly losses: readonly IAutoMovieHumanProducts.IAppearanceLoss[];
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
