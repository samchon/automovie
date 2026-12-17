import type {
  IAutoMovieArchetypeError,
  IAutoMovieGarmentFabric,
  IAutoMovieGarmentPattern,
  IAutoMovieGarmentSeam,
  IAutoMovieGarmentSection,
  IAutoMovieGarmentTopology,
  IAutoMovieGarmentWearer,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { advanceSkirt } from "../internal/garment-skirt/advanceSkirt";
import { draftSkirt } from "../internal/garment-skirt/draftSkirt";
import { fitSkirt } from "../internal/garment-skirt/fitSkirt";
import { sizeSkirt } from "../internal/garment-skirt/sizeSkirt";
import { wearSkirt } from "../internal/garment-skirt/wearSkirt";

/** Unlined flared panels on a prescribed level waistband, in metres, +Y up. */
export namespace AutoMovieArchetypeSkirt {
  /** Independent finished arcs including ease, measured from centre to side. */
  export interface IQuarter {
    /** Sewn waist arc. */
    readonly waist: number;
    /** Hip arc before the straight side continues to flare to the hem. */
    readonly hip: number;
    /** Flat distance from the panel centre to the dart axis. */
    readonly centre: number;
    /** Vertical drop of the dart apex from the waist. */
    readonly depth: number;
  }

  /** Add signed ease per measured arc before distributing dart intake. */
  export interface IShaping {
    readonly waistEase: number;
    readonly hipEase: number;
    readonly centre: number;
    readonly depth: number;
  }

  /** Styles retain separate ease and dart placement on the four body quadrants. */
  export interface IStyle {
    readonly frontLeft: IShaping;
    readonly frontRight: IShaping;
    readonly backLeft: IShaping;
    readonly backRight: IShaping;
    readonly length: number;
    readonly flare: number;
    readonly density: number;
    readonly spacing: number;
    readonly allowances?: IAllowances;
    /**
     * Additional controlling sections between band and hem. Preserve the
     * authored waistband, side slope and dart depth. Draft the narrowest
     * hip in each quarter meeting every specified minimum finished arc.
     */
    readonly profile?: readonly IStation[];
  }

  /** Minimum signed ease in metres relative to each observed skin arc. */
  export interface IStation {
    readonly section: IAutoMovieGarmentSection;
    readonly ease: Omit<IAutoMovieGarmentSection, "center">;
  }

  /** Offsets in metres from the stitch lines to the cut lines. */
  export interface IAllowances {
    readonly seam: number;
    readonly hem: number;
    readonly waist: number;
  }

  /** The same side slope applies to both banks of each join. */
  export interface IDraft {
    readonly frontLeft: IQuarter;
    readonly frontRight: IQuarter;
    readonly backLeft: IQuarter;
    readonly backRight: IQuarter;
    /** Waist to hem. */
    readonly length: number;
    /** Waist to hip notch, above the hem and below all four apices. */
    readonly hipDrop: number;
    /** Outward run of each side from waist to hip. */
    readonly flare: number;
    /** Kilograms per square metre of uncut cloth. */
    readonly density: number;
    /** Maximum flat grid spacing along the grain and across each row. */
    readonly spacing: number;
    readonly allowances?: IAllowances;
  }

  /** A realized cut, independent of support or placement. */
  export interface ICut {
    /** Areal density used to integrate all panels and retained darts. */
    readonly density: number;
    readonly pattern: IAutoMovieGarmentPattern;
    readonly seams: readonly IAutoMovieGarmentSeam[];
    /** Joined exterior. Each retained fold loads its stitched leg. */
    readonly topology: IAutoMovieGarmentTopology;
    /** Drops and sewn circumferences in row order, from waist to hem. */
    readonly drops: readonly number[];
    readonly circumferences: readonly number[];
    /** Angular placement on an unloaded ring in physical particle order. */
    readonly angles: readonly number[];
    /** Gross material retained inside the four V folds in square metres. */
    readonly foldArea: number;
  }

  /** Circular hanger or stationary wearer in the same model frame as the band. */
  export interface ISupport {
    /** Centre of the waist opening, inside the wearer's waist section. */
    readonly waist: IAutoMovieVector3;
    /** Omit for a hanger. Use accepts to select the opening. The final collision check includes every face. */
    readonly wearer?: IAutoMovieGarmentWearer;
    /** Required separation in metres from the encircled triangles. */
    readonly clearance: number;
  }

  /** Static relaxation settings. The supported band never relies on friction. */
  export interface ISettings extends IEquilibrium {
    /** Full material thickness in metres. Omit only for an ideal sheet on a prescribed support. */
    readonly thickness?: number;
    /** Distance compliance in metres per newton. */
    readonly compliance: number;
    /** Distance compliance across a two-triangle bend in metres per newton. */
    readonly bendCompliance: number;
    /** Time step in seconds for relaxation with a rigid distance constraint. */
    readonly step: number;
  }

  /** Distance springs and a positive physical thickness for self-contact. */
  export interface ISpringCloth extends ISettings {
    readonly thickness: number;
  }

  /** Resolve the cut's orthotropic fabric instead of prescribing edge springs. */
  export interface IMaterialSettings extends IEquilibrium {
    /** The material must match the cut density. */
    readonly fabric: IAutoMovieGarmentFabric;
    /** Omit for numerical controls without an experimentally qualified range. */
    readonly limits?: ILimits;
    /** Optional constitutive locking extension, separate from the delivery limit. */
    readonly inextensible?: { readonly limit: number; readonly source: string };
  }

  /** Additional coupon limits for this fabric, independent of the fit's tensile bound. */
  export interface ILimits {
    /** Traceable measurement series or specification for this fabric. */
    readonly source: string;
    /** Maximum extension per flat metre along the two yarns and either bias. */
    readonly warp: number;
    readonly weft: number;
    readonly bias: number;
    /** Maximum fractional shortening along any material direction. */
    readonly compression: number;
    /** Maximum absolute departure of the yarn angle from pi/2 in radians. */
    readonly shear: number;
  }

  /** Tensile and compressive extensions per flat metre, and angular shear in radians. */
  export interface IStrain {
    readonly warp: number;
    readonly weft: number;
    readonly bias: number;
    readonly compression: number;
    readonly shear: number;
    /** Present only when the supplied coupon limits have been verified. */
    readonly source?: string;
  }

  /** Admission criteria and solve budget for a single static fit. */
  export interface IEquilibrium {
    /** Measure the distribution of normal loads over the free cloth. */
    readonly measurePressure?: boolean;
    /** Maximum relaxation steps. */
    readonly steps: number;
    /** Projection sweeps per step, or equal substeps for rigid constraints. */
    readonly iterations: number;
    /** Maximum extension per flat metre along springs or any in-plane direction of a fabric. */
    readonly stretch: number;
    /**
     * Largest acceptable residual speed in metres per second. For compliant
     * cloth, bound drift from force imbalance over sqrt(length / gravity).
     */
    readonly speed: number;
    /** Threaded start with the same fixed waist, packed XYZ. A material fold may turn past the radial tangent. */
    readonly initial?: ArrayLike<number>;
  }

  /** One independent equilibrium observation. */
  export interface IFit {
    readonly topology: IAutoMovieGarmentTopology;
    /** World XYZ triples in physical particle order. */
    readonly positions: Float64Array;
    /** The level waistband remains prescribed even on a worn skirt. */
    readonly support: "prescribed";
    /** Kilograms including the retained folds. */
    readonly mass: number;
    /** Upward force at the band in newtons, including its own weight. */
    readonly reaction: number;
    /** Vertical load from the solve's constraints. Use skin.vertical for loads recovered at skin points. */
    readonly contactReaction: number;
    /** Force and moment audit for a compliant static solve. */
    readonly balance?: IBalance;
    /** Separate test of the delivered compliant fit against actual skin triangles. */
    readonly skin?: ISkinBalance;
    /** Lowest free edge height in world metres. */
    readonly hemHeight: number;
    /** Lower bound on skin separation in metres, null on the hanger. */
    readonly clearance: number | null;
    readonly waistError: number;
    readonly seamResidual: number;
    /** Largest positive spring extension or principal fabric extension per flat metre. */
    readonly stretch: number;
    /** Directional extrema for an orthotropic cut. */
    readonly strain?: IStrain;
    /** Competing starts, their energies in joules and largest particle separation in metres. */
    readonly comparison?: { status: "outside" | "unresolved" } |
      { status: "settled"; directed: number; symmetric: number; distance: number };
    /** Largest residual drift speed across the free particles, metres per second. */
    readonly speed: number;
    readonly steps: number;
  }

  /** Residuals of gravity, the waistband load and outward support reactions. */
  export interface IBalance {
    /** Norm of the resultant force in newtons. */
    readonly force: number;
    /** Norm of the moment about the band centre in newton metres. */
    readonly moment: number;
    /** Largest unbalanced acceleration of a free particle in m/s². */
    readonly acceleration: number;
  }

  /** Load recovery at the observed cloth and skin contacts. */
  export interface ISkinBalance {
    /**
     * Discrete pressure on loaded free cloth when requested and resolved.
     * This excludes the prescribed waist. The peak depends on tessellation
     * and the active set. Physical pressure needs calibrated material data.
     */
    readonly pressure?: IPressure;
    /** Energy lost to relative sliding in joules over an admitted step. */
    readonly dissipation?: number;
    /** Closest measured candidate distance in metres. Null when none lies in the contact window. */
    readonly nearest: number | null;
    /** Whether nonnegative normal loads balance every free particle at the requested speed. */
    readonly status: "balanced" | "unresolved";
    /** Number of candidate contact stencils, including shared features. */
    readonly contacts: number;
    /** Largest remaining acceleration on a free particle, in m/s². */
    readonly acceleration: number;
    /** Vertical component of the recovered loads on free particles, in newtons. */
    readonly vertical: number;
  }

  /** Normal load divided by current barycentric area, in SI units. */
  export interface IPressure {
    /** Sum of compressive loads in newtons, before cancellation of opposing normals. */
    readonly force: number;
    /** Square metres attributed to loaded free particles. */
    readonly area: number;
    /** Area-weighted mean and highest particle pressure in pascals. */
    readonly mean: number;
    readonly peak: number;
    /** First physical particle attaining the peak. */
    readonly particle: number;
  }

  /** Certified against the actual skin, including the free particle loads. */
  export interface IWorn extends IFit {
    readonly skin: ISkinBalance & { readonly status: "balanced" };
  }

  export type Result<T> = IAutoMovieResult<T, IAutoMovieArchetypeError | IAutoMovieGeometryError, null>;

  /** One linear motion of the prescribed band and skin in world metres. */
  export interface IStep {
    /** Positive duration in seconds. */
    readonly duration: number;
    /** World velocity in metres per second at the start, in sewn particle order. */
    readonly velocity: Float64Array;
    /** Displacement of the prescribed band during the step. */
    readonly translation: IAutoMovieVector3;
    /** Skin at the end of the interval. Omit for stationary skin. */
    readonly wearer?: IAutoMovieGarmentWearer;
    /**
     * Optional Coulomb coefficient for this material pair and the speed
     * in m/s below which the sliding law becomes smooth. This does not
     * model a sticking threshold or release the prescribed waistband.
     */
    readonly friction?: { coefficient: number; speed: number; source: string };
  }

  /** Committed state of one admitted step. */
  export interface IResponse {
    readonly fit: IFit;
    readonly support: ISupport;
    readonly velocity: Float64Array;
    /** Residual velocity in metres per second over the gravity time scale. */
    readonly residual: number;
  }

  /**
   * Advance an elastic shell with implicit Euler. Contact defaults to frictionless.
   * Require zero material retardation. Retain the previous state on refusal.
   * Pass the resulting support, fit and velocity to the next interval.
   */
  export function advance(cut: ICut, previous: IFit, support: ISupport,
    settings: IMaterialSettings, step: IStep): Result<IResponse> {
    return advanceSkirt(cut, previous, support, settings, step);
  }

  /** Cut and join two trapezoids, retaining dart intake inside the stitch lines. */
  export function draft(input: IDraft): Result<ICut> {
    return draftSkirt(input);
  }

  /** Make a new cut from two level sections of one wearer in the same anatomical frame. */
  export function fromSections(
    waist: IAutoMovieGarmentSection,
    hip: IAutoMovieGarmentSection,
    style: IStyle,
  ): Result<ICut> {
    return sizeSkirt(waist, hip, style);
  }

  /** Settle on a prescribed envelope. The skin can remain unloaded or unresolved. */
  export function fit(
    cut: ICut,
    support: ISupport,
    settings: ISettings | IMaterialSettings,
  ): Result<IFit> {
    return fitSkirt(cut, support, settings);
  }

  /**
   * Admit only a hanging fit supported by its prescribed band and actual skin
   * triangles. A conservative envelope supplies the initial arrangement.
   * Require frictionless force balance on every free particle.
   */
  export function wear(
    cut: ICut,
    support: ISupport & { wearer: IAutoMovieGarmentWearer },
    settings: ISpringCloth | IMaterialSettings,
  ): Result<IWorn> {
    return wearSkirt(cut, support, settings);
  }
}
