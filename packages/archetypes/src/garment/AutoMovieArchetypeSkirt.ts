import type {
  IAutoMovieArchetypeError,
  IAutoMovieGarmentPattern,
  IAutoMovieGarmentSeam,
  IAutoMovieGarmentSection,
  IAutoMovieGarmentTopology,
  IAutoMovieGarmentWearer,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { draftSkirt } from "../internal/garment-skirt/draftSkirt";
import { fitSkirt } from "../internal/garment-skirt/fitSkirt";
import { sizeSkirt } from "../internal/garment-skirt/sizeSkirt";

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
  }

  /** A realized cut, independent of support or placement. */
  export interface ICut {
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
    /** Omit for a hanger. Supply the encircled skin, excluding e.g. arms. */
    readonly wearer?: IAutoMovieGarmentWearer;
    /** Required separation in metres from the encircled triangles. */
    readonly clearance: number;
  }

  /** Static relaxation settings. The supported band never relies on friction. */
  export interface ISettings {
    /** Distance compliance in metres per newton. */
    readonly compliance: number;
    /** Distance compliance across a two-triangle bend in metres per newton. */
    readonly bendCompliance: number;
    /** Time step in seconds. */
    readonly step: number;
    /** Maximum relaxation steps. */
    readonly steps: number;
    /** Equal substeps per step, each with one constraint sweep. */
    readonly iterations: number;
    /** Maximum allowed tensile extension divided by flat length. */
    readonly stretch: number;
    /** Largest acceptable residual speed in metres per second. */
    readonly speed: number;
    /** Optional already threaded start with the same fixed waist, packed XYZ. */
    readonly initial?: ArrayLike<number>;
  }

  /** One independent equilibrium observation. */
  export interface IFit {
    readonly topology: IAutoMovieGarmentTopology;
    /** World XYZ triples in physical particle order. */
    readonly positions: Float64Array;
    readonly support: "prescribed";
    /** Kilograms including the retained folds. */
    readonly mass: number;
    /** Upward force at the band in newtons, including its own weight. */
    readonly reaction: number;
    /** Upward component of skin contact force, in newtons. */
    readonly contactReaction: number;
    /** Lowest free edge height in world metres. */
    readonly hemHeight: number;
    /** Lower bound on skin separation in metres, null on the hanger. */
    readonly clearance: number | null;
    readonly waistError: number;
    readonly seamResidual: number;
    readonly stretch: number;
    readonly speed: number;
    readonly steps: number;
  }

  export type Result<T> = IAutoMovieResult<T, IAutoMovieArchetypeError | IAutoMovieGeometryError, null>;

  /** Cut and join two trapezoids without trimming the intake or adding allowance. */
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

  /** Settle a fresh copy, refusing incompatible bands and unresolved starts or motion. */
  export function fit(cut: ICut, support: ISupport, settings: ISettings): Result<IFit> {
    return fitSkirt(cut, support, settings);
  }
}
