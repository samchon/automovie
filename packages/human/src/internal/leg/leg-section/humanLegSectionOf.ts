import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanLegAxis, IAutoMovieHumanLegSection, IAutoMovieHumanLegSectionLaw } from "@automovie/interface";
import { HUMAN_LEG_SECTION_CONTACT } from "./HUMAN_LEG_SECTION_CONTACT";
import { humanLegAxisFrameAt } from "../leg-axis/humanLegAxisFrameAt";
import { humanLegSectionLawPoints } from "../leg-section-law/humanLegSectionLawPoints";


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
export function humanLegSectionOf(
  law: IAutoMovieHumanLegSectionLaw.ILaw,
  frames: IAutoMovieHumanLegAxis.IFrames,
  centre: IAutoMovieHumanLegSection.OfCentre,
  strip: IAutoMovieHumanLegSection.OfStrip,
  ankle: IAutoMovieHumanLegSection.OfAnkle,
  s: number,
): IAutoMovieHumanLegSection.ISection {
  const frame: IAutoMovieHumanLegAxis.IFrame = humanLegAxisFrameAt(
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
        : humanLegSectionLawPoints(law, s, frame, centre(s));

  // The thighs meet at the midline and do not pass it.
  const local: AutoMovieVector3Tuple[] = world.map(
    (p: AutoMovieVector3Tuple): AutoMovieVector3Tuple => {
      const z: number =
        p[2] >= 0 ? p[2] : HUMAN_LEG_SECTION_CONTACT * Math.tanh(p[2] / HUMAN_LEG_SECTION_CONTACT);
      const d: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
        [p[0], p[1], z],
        frame.origin,
      );
      return [
        AutoMovieEngineSolidVector.dot(d, frame.u),
        AutoMovieEngineSolidVector.dot(d, frame.v),
        AutoMovieEngineSolidVector.dot(d, frame.n),
      ];
    },
  );
  return { frame, local };
}
