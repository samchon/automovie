import type { IAutoMovieHumanLegGirth } from "@automovie/interface";

import { HUMAN_LEG_GIRTH_CALF_SITE } from "../../../internal/leg/leg-girth/HUMAN_LEG_GIRTH_CALF_SITE";
import { HUMAN_LEG_GIRTH_MID_PATELLA } from "../../../internal/leg/leg-girth/HUMAN_LEG_GIRTH_MID_PATELLA";
import { HUMAN_LEG_GIRTH_SHANK } from "../../../internal/leg/leg-girth/HUMAN_LEG_GIRTH_SHANK";
import { HUMAN_LEG_GIRTH_THIGH } from "../../../internal/leg/leg-girth/HUMAN_LEG_GIRTH_THIGH";
import { HUMAN_LEG_GIRTH_THIGH_SITE } from "../../../internal/leg/leg-girth/HUMAN_LEG_GIRTH_THIGH_SITE";
import { humanLegGirthOf } from "../../../internal/leg/leg-girth/humanLegGirthOf";
import { humanLegGirthRatioAt } from "../../../internal/leg/leg-girth/humanLegGirthRatioAt";
import { humanLegGirthTapeStation } from "../../../internal/leg/leg-girth/humanLegGirthTapeStation";

/**
 * The girth the leg's section asks for along the walk: each tape at its
 * published site, the landmark shares between, and a monotone cubic through
 * them (Fritsch and Carlson), so every run between two knots rises or falls
 * once and no combination of tapes makes a section overshoot its knots.
 *
 * Sites: the calf tape at the leg's maximum girth below the knee (the shank
 * landmark where the references' calf peaks), the knee tape at mid-patella,
 * {@link MID_PATELLA} under the knee centre (the references: 36 mm; ANSUR II
 * puts it 16.9 mm below the lateral epicondyle in women and 3.3 mm in men, with
 * the joint centre at the epicondyles), and the thigh tape at the widest girth
 * just under the crotch (ISO 8559-1 5.3.20). The shares between are the
 * references' girths over their own calf maximum (shank) or thigh maximum
 * (thigh) at each landmark row, their medians over f1, f2, m1 and m2.
 */
export namespace AutoMovieHumanLegGirth {
  /**
   * Mid-patella under the knee centre, world mm: the median of the references
   * (f1 38, f2 34, m1 36, m2 36).
   */
  export const MID_PATELLA = HUMAN_LEG_GIRTH_MID_PATELLA;

  /**
   * Shank rows, `[share of the shank, girth over the calf tape]`: the medians
   * over the four references of the hull girth at the row over the person's own
   * calf maximum (rows 0.15 to 0.65). The rows 0.07 (29 mm under the knee
   * centre) is the knee tape's site's neighbour and is left to the knee knot.
   */
  export const SHANK = HUMAN_LEG_GIRTH_SHANK;

  /**
   * The calf tape's site, a share of the shank from the knee centre: the shank
   * row the girth law reaches the calf tape at (ratio 1), the calf's maximum on
   * the references (0.335 to 0.345 of the shank). The gastrocnemius bellies
   * stand there, since they are what makes the calf's maximum.
   */
  export const CALF_SITE = HUMAN_LEG_GIRTH_CALF_SITE;

  /**
   * Thigh rows, `[share of the thigh, girth over the thigh tape]`: the same
   * over the person's own maximum over the thigh rows (0.25 is the widest). The
   * row 1 is the knee centre and is left to the knee knot.
   */
  export const THIGH = HUMAN_LEG_GIRTH_THIGH;

  /**
   * The thigh tape's site, a share of the thigh from the hip centre: the
   * input's declared definition, ISO 8559-1 5.3.20, the widest girth under the
   * gluteal fold, which is the thigh row 0.25 (the references' widest row). The
   * thigh rows are read relative to their own ratio here, so the tape stands at
   * this share whatever row it falls between; an input measured at another site
   * moves only this declaration.
   */
  export const THIGH_SITE = HUMAN_LEG_GIRTH_THIGH_SITE;

  /**
   * A table's ratio at a share: linear between its two rows either side, held
   * at the end rows past them.
   *
   * @param table Rows `[share, ratio]` by increasing share.
   * @param share The share read.
   */
  export function ratioAt(
    table: IAutoMovieHumanLegGirth.RatioAtTable,
    share: number,
  ): number {
    return humanLegGirthRatioAt(table, share);
  }

  /**
   * The thigh tape's station: the person's furrow height when it stands above
   * the next thigh row (the tape's knot must keep the rows' order), else
   * {@link THIGH_SITE} of the thigh.
   *
   * @param input The law's input.
   * @returns The station, mm.
   */
  export function tapeStation(input: IAutoMovieHumanLegGirth.IInput): number {
    return humanLegGirthTapeStation(input);
  }

  /**
   * The girth law.
   *
   * @param input The tapes, the joints and the scale.
   * @returns The girth the section asks for at a station, mm, held at the end
   *   knots past them.
   */
  export function of(
    input: IAutoMovieHumanLegGirth.IInput,
  ): IAutoMovieHumanLegGirth.OfResult {
    return humanLegGirthOf(input);
  }
}
