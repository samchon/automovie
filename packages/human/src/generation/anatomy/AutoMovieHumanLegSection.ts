import type {
  IAutoMovieHumanLegAxis,
  IAutoMovieHumanLegSection,
  IAutoMovieHumanLegSectionLaw,
} from "@automovie/interface";

import { HUMAN_LEG_SECTION_CONTACT } from "../../internal/leg/leg-section/HUMAN_LEG_SECTION_CONTACT";
import { humanLegSectionOf } from "../../internal/leg/leg-section/humanLegSectionOf";

/**
 * One station's section: its plane and its points in it, `[x, z, lift]`, in
 * the canonical (left) frame.
 *
 * Between the two rings' reaches the section is the law's about the centre line;
 * within each reach, the root strip's ring at the station's share of it, which
 * runs from the trunk's crotch ring or the foot's ankle ring to the law's own section
 * there (`AutoMovieHumanLimbRootStrip`). Then the thighs meet at the midline
 * and do not pass it: a point on the far side of the midline is folded back by
 * a smooth `tanh` of the contact's softness.
 */
export namespace AutoMovieHumanLegSection {
  /** Softness of the thighs' contact at the midline, mm. */
  export const CONTACT = HUMAN_LEG_SECTION_CONTACT;

  /**
   * The section at station s, canonical.
   *
   * @param law The leg's section law.
   * @param frames The leg's frames.
   * @param centre The centre line: the chart origin's offset from the frame origin at a station.
   * @param strip The root strip from the crotch ring down the law's crotch reach: its ring at a share of the reach, 0 at the crotch ring, composed by the leg chain (`AutoMovieHumanLimbRootStrip`).
   * @param ankle The root strip from the foot's ankle ring up the law's ankle reach: its ring at a share of the reach, 0 at the ankle ring.
   * @param s The station.
   */
  export function of(
    law: IAutoMovieHumanLegSectionLaw.ILaw,
    frames: IAutoMovieHumanLegAxis.IFrames,
    centre: IAutoMovieHumanLegSection.OfCentre,
    strip: IAutoMovieHumanLegSection.OfStrip,
    ankle: IAutoMovieHumanLegSection.OfAnkle,
    s: number,
  ): IAutoMovieHumanLegSection.ISection {
    return humanLegSectionOf(law, frames, centre, strip, ankle, s);
  }
}
