import type {
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentDeclaration,
} from "@automovie/interface";

import { declareTrousers } from "../../internal/garment-trousers/declareTrousers";

/**
 * Four quarters with a cut-on waistband, drafted as `designs/titan` of
 * FreeSewing (MIT), https://github.com/freesewing/freesewing, with the darts of
 * GarmentCode's trousers (MIT), https://github.com/maria-korosteleva/GarmentCode.
 * All lengths are metres.
 */
export namespace AutoMovieArchetypeTrousers {
  /**
   * Arcs from centre front or centre back to the side, one per body
   * quadrant. Give a section name instead to size the cut on a wearer.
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
    readonly arcs: string | IQuarters;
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
    /** Distance of the apex from the waist, square to it, above the full seat. */
    readonly depth: number;
    /** Distance along the waist from the centre seam to the dart's middle. */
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

  /** The pairs of pockets, each named by its mouths. */
  export interface IPockets {
    /** Slanted mouths from the waistband to the side of the full seat. */
    readonly front: boolean;
    /** Level mouths behind the seat. */
    readonly back: boolean;
  }

  export interface IParams {
    /** Pockets a hand can go into. */
    readonly pockets: IPockets;
    /**
     * Areal density of the cloth in kg/m².
     *
     * @exclusiveMinimum 0
     */
    readonly density: number;
    /** What was measured of the cloth besides its density, by which it hangs and folds. */
    readonly fabric?: IAutoMovieGarmentDeclaration["fabric"];
    /** Skin arcs at the supported waist. */
    readonly waist: string | IQuarters;
    /** Signed addition to each sewn waist arc. */
    readonly waistEase: IQuarters;
    /** Skin arcs at the full seat. */
    readonly seat: string | IQuarters;
    /** Signed addition to each seat arc. */
    readonly seatEase: IQuarters;
    /**
     * Sections between the waist and the full seat in increasing drop, such
     * as the abdomen. The widest one governs the seat, and trousers that are
     * still too narrow at another are reported.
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
    /** Depth of the cut-on waistband, which the wearer's waist holds. */
    readonly band: number;
    /** Waist to full seat, between band and fork. */
    readonly depth: number;
    /**
     * Length of the skin down the side from the waist to the full seat. The outseam is
     * as long there. Absent: the side's corner of the waist stands above the centre's by
     * the block's average share of `depth`.
     */
    readonly side?: number;
    /**
     * Teeth or buttons of a fly that opens the straight upper part of the front's centre
     * seam, as shares of the way up from the bend of the crotch to the waist, between 0
     * and 1, each above the last. The dressing fastens them as `fly.0`, `fly.1` and so on,
     * and the waist above them as `fly.waist`. Absent: the seam is sewn up to the waist.
     */
    readonly fly?: readonly number[];
    readonly left: ILeg;
    readonly right: ILeg;
    readonly allowance: IAllowance;
    /**
     * Straight pieces each curve and each half hem is drawn with.
     *
     * @type uint32
     * @minimum 4
     * @maximum 64
     */
    readonly segments: number;
    /**
     * Widest step between neighbouring vertices along the sewn outlines, metres.
     * Trousers to be worn need one fine enough to fold. Absent, the pieces keep
     * only the vertices of their outlines.
     *
     * @exclusiveMinimum 0
     */
    readonly spacing?: number;
  }

  /**
   * Declare the trousers, each quarter from its own arcs.
   *
   * The forks go round the eased thigh, the waist tilts until the centre seams are as
   * long as the crotch arcs, and the side stands as high as its own skin is long. The back takes more of the leg's girth than the front, and both of its
   * seams are as long as the front's. A dart adds its intake to the cut waist, so
   * the sewn waist keeps the arcs.
   *
   * Hands find the sites `waistbandFront`, `hemLeft`, `hemRight` and the pockets
   * `pocketFrontLeft`, `pocketFrontRight`, `pocketBackLeft` and
   * `pocketBackRight`.
   *
   * @param params The wearer's measures with the trousers' signed ease.
   * @returns The four quarters, darts and seam constraints for the cut.
   */
  export function draft(
    location: IAutoMovieCompilerLocation | undefined,
    params: IParams,
  ): IAutoMovieGarmentDeclaration {
    return declareTrousers(location, params);
  }
}
