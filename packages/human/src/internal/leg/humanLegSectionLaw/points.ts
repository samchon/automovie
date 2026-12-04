import type { AutoMovieVector3Tuple, IAutoMovieHumanLegAxis, IAutoMovieHumanLegSectionLaw } from "@automovie/interface";
import { AutoMovieHumanLegSampling } from "../../../generation/AutoMovieHumanLegSampling";

import { radii } from "./radii";

export function points(
  law: IAutoMovieHumanLegSectionLaw.ILaw,
  s: number,
  frame: IAutoMovieHumanLegAxis.IFrame,
  centre: IAutoMovieHumanLegSectionLaw.PointsCentre,
): AutoMovieVector3Tuple[] {
  const r: number[] = radii(law.tube(s));
  return AutoMovieHumanLegSampling.PHASES.map(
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
