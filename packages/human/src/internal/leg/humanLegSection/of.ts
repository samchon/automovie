import type { AutoMovieVector3Tuple, IAutoMovieHumanLegAxis, IAutoMovieHumanLegSection, IAutoMovieHumanLegSectionLaw } from "@automovie/interface";
import { AutoMovieHumanLegAxis } from "../../../generation/AutoMovieHumanLegAxis";
import { AutoMovieHumanLegSectionLaw } from "../../../generation/AutoMovieHumanLegSectionLaw";
import { AutoMovieHumanLegVector } from "../../../generation/AutoMovieHumanLegVector";

import { CONTACT } from "./CONTACT";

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
