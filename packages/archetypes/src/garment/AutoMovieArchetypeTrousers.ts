import type {
  IAutoMovieError,
  IAutoMovieGarmentPattern,
  IAutoMovieGarmentSeam,
  IAutoMovieGarmentTopology,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { draftTrousers } from "../internal/garment-trousers/draftTrousers";
import { prepareTrousers } from "../internal/garment-trousers/prepareTrousers";

/** Four quarters with a cut-on waistband. All lengths are metres. */
export namespace AutoMovieArchetypeTrousers {
  export interface ILeg {
    /** Circumference enclosing the leg along the covered length. */
    readonly thigh: number;
    /** Finished length from the fork to this hem. */
    readonly inseam: number;
    /** Distance from the crotch section to the knee along the thigh. */
    readonly knee: number;
    /** Additional leg circumference. */
    readonly ease: number;
  }

  export interface IParams {
    /**
     * Areal density in kg/m². Defaults to unit density.
     *
     * @exclusiveMinimum 0
     */
    readonly density?: number;
    /** Supported waist and largest seat circumferences. */
    readonly waist: number;
    readonly seat: number;
    /** Addition to the seat circumference. */
    readonly seatEase: number;
    /** Waist to fork, including the cut-on band. */
    readonly rise: number;
    readonly band: number;
    /** Waist to full seat, between band and fork. */
    readonly depth: number;
    /** Fraction of the crotch extension cut on the front quarter.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 1
     */
    readonly frontShare: number;
    readonly left: ILeg;
    readonly right: ILeg;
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
    readonly fit: (pose: IPose) => IAutoMovieResult<IFit, IAutoMovieError, null>;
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

  /** Grade the rise independently of both straight leg seams. */
  export function draft(params: IParams): IAutoMovieResult<IDraft, IAutoMovieError, null> {
    return draftTrousers(params);
  }

  /**
   * Sew both legs and bind the supported waist and articulated sections.
   * The circular envelope uses measured girths. Check the placed triangles
   * against the actual wearer separately for clearance and fabric strain.
   */
  export function prepare(params: IParams): IAutoMovieResult<IPrepared, IAutoMovieError, null> {
    return prepareTrousers(params);
  }
}
