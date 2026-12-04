import { AutoMovieEngineLoftRelief, AutoMovieEngineSplineCurve } from "@automovie/engine";
import type { IAutoMovieHumanTrunkSection, IAutoMovieHumanTrunkTapes, IAutoMovieLoftRelief } from "@automovie/interface";
import { AutoMovieHumanTrunkQuadrant } from "../../../generation/AutoMovieHumanTrunkQuadrant";
import { AutoMovieHumanTrunkRing } from "../../../generation/AutoMovieHumanTrunkRing";

import { PHASES } from "./PHASES";

export function points(
  s: IAutoMovieHumanTrunkSection,
  reliefs: readonly IAutoMovieLoftRelief[],
  count: number = PHASES,
): IAutoMovieHumanTrunkTapes.PointsResult {
  const c: number[] = AutoMovieHumanTrunkRing.controls(s);
  return Array.from(
    { length: count },
    (_: unknown, i: number): [number, number] => {
      const t: number = (2 * Math.PI * i) / count;
      const p: [number, number, number, number] =
        AutoMovieEngineSplineCurve.evaluate(
          c,
          AutoMovieHumanTrunkQuadrant.ORDER,
          t,
        );
      let x: number = p[0];
      let z: number = p[1];
      for (const r of reliefs) {
        const d: number = AutoMovieEngineLoftRelief.height(r, s.y, t)[0];
        x += d * r.axis[0];
        z += d * r.axis[2];
      }
      return [x, z];
    },
  );
}
