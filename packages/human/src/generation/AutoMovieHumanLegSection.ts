import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanLegAxis,
  IAutoMovieHumanLegSection,
  IAutoMovieHumanLegSectionLaw,
} from "@automovie/interface";

import { AutoMovieHumanLegAxis } from "./AutoMovieHumanLegAxis";
import { AutoMovieHumanLegSectionLaw } from "./AutoMovieHumanLegSectionLaw";
import { AutoMovieHumanLegVector } from "./AutoMovieHumanLegVector";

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
  export const CONTACT: number = 1.5;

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
    const frame: IAutoMovieHumanLegAxis.IFrame = AutoMovieHumanLegAxis.frameAt(
      frames,
      s,
    );
    const depth: number = law.top - s;
    const rise: number = s - law.bottom;
    const world: AutoMovieVector3Tuple[] =
      depth < law.crotchReach
        ? strip(depth / law.crotchReach)
        : rise < law.ankleReach
          ? ankle(rise / law.ankleReach)
          : AutoMovieHumanLegSectionLaw.points(law, s, frame, centre(s));

    // The thighs meet at the midline and do not pass it.
    const local: AutoMovieVector3Tuple[] = world.map(
      (p: AutoMovieVector3Tuple): AutoMovieVector3Tuple => {
        const z: number =
          p[2] >= 0 ? p[2] : CONTACT * Math.tanh(p[2] / CONTACT);
        const d: AutoMovieVector3Tuple = AutoMovieHumanLegVector.sub(
          [p[0], p[1], z],
          frame.origin,
        );
        return [
          AutoMovieHumanLegVector.dot(d, frame.u),
          AutoMovieHumanLegVector.dot(d, frame.v),
          AutoMovieHumanLegVector.dot(d, frame.n),
        ];
      },
    );
    return { frame, local };
  }
}
