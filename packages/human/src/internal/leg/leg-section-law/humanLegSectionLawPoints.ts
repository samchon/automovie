import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanLegAxis,
  IAutoMovieHumanLegSectionLaw,
} from "@automovie/interface";

import { HUMAN_LEG_SAMPLING_PHASES } from "../leg-sampling/HUMAN_LEG_SAMPLING_PHASES";
import { humanLegSectionLawRadii } from "./humanLegSectionLawRadii";

/**
 * World points of the law's section at a station, canonical, at the leg's
 * phases.
 *
 * @param s The station.
 * @param frame The section plane at the station.
 * @param centre The chart origin's offset from the frame origin, `[along u,
 *   along v]` mm.
 */
export function humanLegSectionLawPoints(
  law: IAutoMovieHumanLegSectionLaw.ILaw,
  s: number,
  frame: IAutoMovieHumanLegAxis.IFrame,
  centre: IAutoMovieHumanLegSectionLaw.PointsCentre,
): AutoMovieVector3Tuple[] {
  const r: number[] = humanLegSectionLawRadii(law.tube(s));
  return HUMAN_LEG_SAMPLING_PHASES.map(
    (t: number, m: number): AutoMovieVector3Tuple => {
      const x: number = centre[0] + r[m]! * Math.cos(t);
      const z: number = centre[1] + r[m]! * Math.sin(t);
      return [0, 1, 2].map(
        (c: number): number =>
          frame.origin[c]! + x * frame.u[c]! + z * frame.v[c]!,
      ) as AutoMovieVector3Tuple;
    },
  );
}
