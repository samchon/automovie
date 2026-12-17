import type {
  IAutoMovieError,
  IAutoMovieGarmentFabric,
  IAutoMovieGarmentPattern,
  IAutoMovieGarmentSeam,
  IAutoMovieGarmentTopology,
  IAutoMovieGarmentWearer,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { draftTrousers } from "../internal/garment-trousers/draftTrousers";
import { prepareTrousers } from "../internal/garment-trousers/prepareTrousers";

/** Four quarters with a cut-on waistband. All lengths are metres. */
export namespace AutoMovieArchetypeTrousers {
  /**
   * Arcs from centre front or centre back to the side, one per body
   * quadrant. `AutoMovieHumanGarmentWearer.section` measures skin arcs in
   * this form.
   */
  export interface IQuarters {
    readonly frontLeft: number;
    readonly frontRight: number;
    readonly backLeft: number;
    readonly backRight: number;
  }

  /** One value for the front quarters and one for the back. */
  export interface IFaces {
    readonly front: number;
    readonly back: number;
  }

  /** A measured body section between the waist and the full seat. */
  export interface ILevel {
    /** Distance below the waist. */
    readonly drop: number;
    /** Skin arcs at this level. */
    readonly arcs: IQuarters;
    /** Signed addition to each arc. */
    readonly ease: IQuarters;
  }

  /**
   * A straight waist dart, sewn closed from the waistband to its apex. Its
   * intake shapes the quarter between the waist and the seat beyond what
   * the centre and side seams take.
   */
  export interface IDart {
    readonly quarter: keyof IQuarters;
    /** Open run between the legs at the waist. */
    readonly intake: number;
    /** Apex drop below the waist, above the full seat. */
    readonly depth: number;
    /** Distance from the centre seam to the dart axis at the waist. */
    readonly centre: number;
  }

  export interface ILeg {
    /** Skin girth just below the fork. */
    readonly thigh: number;
    /** Least circumference ease at the thigh and the knee. */
    readonly ease: number;
    /** Distance from the fork to the knee along the thigh. */
    readonly knee: number;
    /** Skin girth at the knee. The finished knee adds `ease`. */
    readonly kneeGirth: number;
    /** Finished circumference of the leg opening. */
    readonly hem: number;
    /** Girth of the largest section that must pass the opening, such as the heel and instep. */
    readonly passage: number;
    /** Finished length from the fork to this hem. */
    readonly inseam: number;
  }

  /** Cut-line offsets from the stitch line. */
  export interface IAllowance {
    /** Rise, inseam and outseam. */
    readonly seam: number;
    readonly waist: number;
    readonly hem: number;
  }

  export interface IParams {
    /**
     * Areal density in kg/m². Defaults to unit density.
     *
     * @exclusiveMinimum 0
     */
    readonly density?: number;
    /** Skin arcs at the supported waist. */
    readonly waist: IQuarters;
    /** Signed addition to each sewn waist arc. */
    readonly waistEase: IQuarters;
    /** Skin arcs at the full seat. */
    readonly seat: IQuarters;
    /** Signed addition to each seat arc. */
    readonly seatEase: IQuarters;
    /**
     * Sections between the waist and the full seat in increasing drop, such
     * as the abdomen. The outseam runs straight between consecutive levels.
     */
    readonly levels: readonly ILevel[];
    /** At most one dart per quarter, typically one in each back quarter. */
    readonly darts: readonly IDart[];
    /** Skin arcs from the centre front and centre back waist to the fork point. */
    readonly crotch: IFaces;
    /** Signed addition to each crotch arc. */
    readonly crotchEase: IFaces;
    /** Horizontal take-up of each centre seam between waist and seat. */
    readonly centre: IFaces;
    /** Waist to fork, including the cut-on band. */
    readonly rise: number;
    readonly band: number;
    /** Waist to full seat, between band and fork. */
    readonly depth: number;
    readonly left: ILeg;
    readonly right: ILeg;
    readonly allowance: IAllowance;
    /** Segments per half leg and per crotch curve.
     *
     * @type uint32
     * @minimum 4
     * @maximum 64
     */
    readonly segments: number;
  }

  export interface IDraft {
    readonly pattern: IAutoMovieGarmentPattern;
    readonly seams: readonly IAutoMovieGarmentSeam[];
  }

  /** Sagittal bend in the wearer frame. Angles are forward from down in degrees. */
  export interface IBend {
    /** Lateral distance from the sagittal plane to the leg axis below the fork. */
    readonly offset: number;
    readonly thigh: number;
    readonly shin: number;
  }

  export interface IPose {
    /** Centre of the supported top edge, +Y up, +Z forward, +X wearer's left. */
    readonly waist: IAutoMovieVector3;
    readonly left: IBend;
    readonly right: IBend;
  }

  export interface IPrepared extends IDraft {
    readonly topology: IAutoMovieGarmentTopology;
    /** Physical stations of the moving sections, before material chart splits. */
    readonly sections: (side: "left" | "right") => ISections;
    /** Supported kinematic placement in physical particle order. */
    readonly fit: (
      pose: IPose,
    ) => IAutoMovieResult<IFit, IAutoMovieError, null>;
    /**
     * Dress an actual standing wearer. Each row first lies on the wearer's
     * own section at its drop, around the convex hull at the Steiner offset
     * that keeps its sewn girth. The cut then settles under gravity and its
     * fabric with the waistband held, against frictionless skin. The settled
     * drape is admitted only if no face's principal stretch exceeds the
     * limit. Check contact and coverage on the result.
     */
    readonly wear: (
      input: IWear,
    ) => IAutoMovieResult<IWorn, IAutoMovieError, null>;
  }

  export interface IWear {
    /** Neutral skin with hip, knee and ankle centres, in the waist's frame. */
    readonly wearer: IAutoMovieGarmentWearer;
    /** Centre of the waist opening, inside the wearer's waist section. */
    readonly waist: IAutoMovieVector3;
    /** Woven law of the cut, at the cut's areal density. */
    readonly fabric: IAutoMovieGarmentFabric;
    /**
     * Least initial distance from each convex section in metres. It keeps
     * the first placement off the skin and is no material gap.
     *
     * @minimum 0
     */
    readonly standoff: number;
    /**
     * Least settled gap between the skin and the cloth's mid-surface, at
     * least half the fabric's thickness.
     *
     * @minimum 0
     */
    readonly clearance: number;
    /**
     * Largest admitted principal extension per flat metre of the settled
     * drape, a delivery threshold separate from the fabric's own limit.
     *
     * @minimum 0
     */
    readonly stretch: number;
    /**
     * Largest residual speed in m/s over the drape's gravitational time.
     *
     * @exclusiveMinimum 0
     */
    readonly speed: number;
    /**
     * Settling steps and descent iterations per step.
     *
     * @type uint32
     * @minimum 1
     */
    readonly steps: number;
    /**
     * @type uint32
     * @minimum 1
     */
    readonly iterations: number;
  }

  export interface IWorn {
    /** Settled packed XYZ metres in physical particle order. */
    readonly positions: Float64Array;
    /** Worst faces of the settled drape. */
    readonly strain: IStrain;
    /** The initial placement the drape settled from, in the same order. */
    readonly placed: Float64Array;
    /** Settling steps used. */
    readonly steps: number;
    /** Residual speed in m/s at rest. */
    readonly speed: number;
  }

  /** Worst faces against the flat charts, as in the material strain measure. */
  export interface IStrain {
    /** Largest principal stretch σ₁, current length per material metre. */
    readonly principal: IPeak;
    /** Smallest principal stretch σ₂ = J/σ₁. */
    readonly minimum: IPeak;
    /** Largest absolute angle change between warp and weft, in radians. */
    readonly shear: IPeak;
  }

  export interface IPeak {
    /** Triangle ordinal in the topology. */
    readonly face: number;
    readonly value: number;
  }

  /** The angle bisector cuts the knee ring. Lower stations rotate with the shin. */
  export interface ISections {
    readonly ring: readonly number[];
    readonly shin: readonly number[];
  }

  export interface IFit {
    readonly positions: Float64Array;
    /** Cuff centres in the same space as the waist. */
    readonly left: IAutoMovieVector3;
    readonly right: IAutoMovieVector3;
  }

  /**
   * Draft each quarter from its own arcs at the waist, every measured level
   * and the seat. The side seam sits at the seat quadrant boundary and
   * moves at each higher level so the front and back outseams measure the
   * same between consecutive levels. Each dart adds its intake to the
   * drafted waist between its legs, so the sewn waist keeps the arcs. The crotch extensions follow the crotch
   * arcs. Each leg tapers from the fork to the knee and hem with the
   * same inseam and outseam run on its front and back.
   */
  export function draft(
    params: IParams,
  ): IAutoMovieResult<IDraft, IAutoMovieError, null> {
    return draftTrousers(params);
  }

  /**
   * Sew both legs and bind the supported waist and articulated sections.
   * The circular envelope uses the finished girths. Check the placed triangles
   * against the actual wearer separately for clearance and fabric strain.
   */
  export function prepare(
    params: IParams,
  ): IAutoMovieResult<IPrepared, IAutoMovieError, null> {
    return prepareTrousers(params);
  }
}
