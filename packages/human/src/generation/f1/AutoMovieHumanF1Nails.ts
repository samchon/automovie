import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanF1Nails,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import { HUMAN_F1_NAILS_CHORD_MM } from "../../internal/digit/f1-nails/HUMAN_F1_NAILS_CHORD_MM";
import { HUMAN_F1_NAILS_ROWS } from "../../internal/digit/f1-nails/HUMAN_F1_NAILS_ROWS";
import { humanF1NailsAll } from "../../internal/digit/f1-nails/humanF1NailsAll";
import { humanF1NailsBedded } from "../../internal/digit/f1-nails/humanF1NailsBedded";
import { humanF1NailsCreate } from "../../internal/digit/f1-nails/humanF1NailsCreate";
import { humanF1NailsNames } from "../../internal/digit/f1-nails/humanF1NailsNames";
import type { IHumanDigitNailsParams } from "../../internal/limbs/nails/IHumanDigitNailsParams";

/**
 * f1's twenty nails: which distal segment each digit's nail stands on, how that segment's axes read as distal and dorsal, and the
 * digit's proportions with their sources. The law is `AutoMovieHumanNail.create`, the same for every row; a row holds only what
 * anatomy gives per ray.
 *
 * What a nail consumes of its digit, and nothing else: the distal segment's frame at the pose (its origin, the last joint's centre,
 * and two of its axes), and the digit family's own lofted skin from that joint to its tip. How the digit's root is built does not
 * enter.
 *
 * Sources, with how each was read:
 *
 * - Jung JW, Kim KS, Shin JH, Kwon YJ, Hwang JH, Lee SY. Fingernail configuration. Arch Plast Surg 2015;42(6):753-760, table 1 (read
 *   in the paper's table): 150 Korean women. Nail width between the lowest points of the lateral grooves over the breadth across the
 *   distal interphalangeal joint, from the two means: thumb 13.2 / 18.8, index 11.1 / 15.4, middle 11.5 / 15.1, ring 10.7 / 14.4,
 *   little 8.8 / 12.0. Radius of the plate at its crown, by radius gauges, over that width: 9.6 / 13.2, 7.4 / 11.1, 7.3 / 11.5,
 *   6.8 / 10.7, 5.2 / 8.8. Width over length from the proximal fold's groove to the fingertip: 0.91 for every finger of the women. f1 is
 *   a woman, which selects the women's rows.
 * - Bellinato F et al. Arch Dermatol Res 2023;315(3):593-600 (read as extracted text): fingernail plate thickness by ultrasound,
 *   right hand, digits I to V: 0.48, 0.47, 0.47, 0.45, 0.42 mm.
 * - MakeHuman's base mesh (HM08, `MPFB2`'s `toenails` vertex group, read on the young average woman): a toenail's breadth over its
 *   toe's, and over the length from its fold to the toe's tip: hallux 0.58 and 0.81, second 0.66 and 0.87, third 0.66 and 1.05,
 *   fourth 0.63 and 1.03, fifth 0.52 and 0.81. Palomo-Lopez P et al. Diagnostics 2020;10(3):147 gives a second toe's matrix 8.80 mm
 *   wide and its nail bed 5.68 mm long; the bed excludes the lunula and the free edge, so it is no measure of the plate in view.
 * - López Ripado O et al. Clin Anat 2024;37(3):366-374, figure 2 and table 3 (10.1002/ca.24145): longitudinal ultrasound of healthy
 *   hallux plates in 38 women, 0.60 mm for the left hallux and 0.57 mm for the right. The generated pair uses the left source row.
 * - Ha GU, Kim JH, Ha D-L, Lee H, Lee S-J. J Dermatol 2024;51(8):1117-1119 (read as extracted text): on axial ultrasound the
 *   plate's lateral tip under its apex over the height to the bottom of the distal phalanx: thumb 40.1 %, middle finger 40.2 %, hallux
 *   34.3 %, third toe 31.7 %.
 *
 * Estimates, where no source was found; each is one number for every digit it applies to:
 *
 * - `fold`: the proximal fold's lip stands one fingernail plate's thickness over the plate (0.46 mm, the mean of Bellinato's five).
 * - `lunula`: the proximal fold's arc has a radius of one plate width.
 * - The lesser toes use the fingernail plate mean until measurements by toe are available.
 */
export namespace AutoMovieHumanF1Nails {
  /** The rows, one per digit of a side. */
  export const ROWS = HUMAN_F1_NAILS_ROWS;

  /** The chord of the merge's blend either side of the fold's curve, mm: the fold's rounding, a quarter of the bed's ramp. */
  export const CHORD_MM = HUMAN_F1_NAILS_CHORD_MM;

  /** The plate's and the bed's names for a digit. */
  export function names(digit: string): INamesResult {
    return humanF1NailsNames(digit);
  }

  /**
   * One digit's nail from its placed family and the frames at the pose.
   *
   * @param family The digit's family at the pose, without its bed.
   * @param frames Every segment's frame at the pose.
   */
  export function create(
    family: IAutoMovieHumanConicLoft.IFamily,
    frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
    params?: IHumanDigitNailsParams,
  ): IAutoMovieHumanF1Nails.IMade {
    return humanF1NailsCreate(family, frames, params);
  }

  /**
   * The nails of one side's digits, each from its own digit and the frames, made once.
   *
   * @param families The digits' families at the pose, without their beds.
   * @param frames Every segment's frame at the pose.
   */
  export function all(
    families: readonly IAutoMovieHumanConicLoft.IFamily[],
    frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
    params?: IHumanDigitNailsParams,
  ): IAutoMovieHumanF1Nails.IMade[] {
    return humanF1NailsAll(families, frames, params);
  }

  /**
   * A digit's family with its nail's bed: the family every reader of the digit takes, so the skin under the plate is the bed's.
   *
   * @param family The digit's family at the pose.
   * @param made Its nail.
   * @param close Whether the family is lofted for a close-up of the nail, with the free edge's strip; absent, the figure's level.
   */
  export function bedded(family: IAutoMovieHumanConicLoft.IFamily, made: IAutoMovieHumanF1Nails.IMade, close: boolean | undefined = undefined): IAutoMovieHumanConicLoft.IFamily {
    return humanF1NailsBedded(family, made, close);
  }

  /** The result of `names`. */
  export interface INamesResult {
    /** The nail plate's name. */
    plate: string;

    /** The nail bed's name. */
    bed: string;
  }
}
