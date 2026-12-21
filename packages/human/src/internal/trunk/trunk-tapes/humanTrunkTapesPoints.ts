import {
  AutoMovieGeometryLoftRelief,
  AutoMovieGeometrySplineCurve,
} from "@automovie/geometry";
import type {
  IAutoMovieHumanTrunkSection,
  IAutoMovieHumanTrunkTapes,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { HUMAN_TRUNK_QUADRANT_ORDER } from "../trunk-quadrant/HUMAN_TRUNK_QUADRANT_ORDER";
import { humanTrunkRingControls } from "../trunk-ring/humanTrunkRingControls";
import { HUMAN_TRUNK_TAPES_PHASES } from "./HUMAN_TRUNK_TAPES_PHASES";

/**
 * A section's points in its plane `[x, z]`, the reliefs that reach its
 * height moving them along their axes.
 */
export function humanTrunkTapesPoints(
  s: IAutoMovieHumanTrunkSection,
  reliefs: readonly IAutoMovieLoftRelief[],
  count: number = HUMAN_TRUNK_TAPES_PHASES,
  controls: readonly number[] = humanTrunkRingControls(s),
): IAutoMovieHumanTrunkTapes.PointsResult {
  return Array.from(
    { length: count },
    (_: unknown, i: number): [number, number] => {
      const t: number = (2 * Math.PI * i) / count;
      const p: [number, number, number, number] =
        AutoMovieGeometrySplineCurve.evaluate(
          controls,
          HUMAN_TRUNK_QUADRANT_ORDER,
          t,
        );
      let x: number = p[0];
      let z: number = p[1];
      for (const r of reliefs) {
        const d: number = AutoMovieGeometryLoftRelief.height(r, s.y, t)[0];
        x += d * r.axis[0];
        z += d * r.axis[2];
      }
      return [x, z];
    },
  );
}
