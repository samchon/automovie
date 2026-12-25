import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedRig,
  IAutoMovieStagedBody,
} from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { IMeasureSource } from "../motion-measuring/IMeasureSource";
import { coordinateCubic } from "../motion-measuring/coordinateCubic";
import { coordinateKnots } from "../motion-measuring/coordinateKnots";
import { coordinateValue } from "../motion-measuring/coordinateValue";
import { existenceEdges } from "../motion-measuring/existenceEdges";
import { missingBody } from "../motion-measuring/missingBody";
import { sourceCubics } from "../motion-measuring/sourceCubics";

/** A weighted sum of coordinates of one body. Between two knots it is one cubic, so its range is exact. */
export function sourceSum(
  { motion }: IMeasureContext,
  number: number,
  { coordinates, factors }: Pick<IAutoMovieResolvedRig.ISum, "coordinates" | "factors">,
  interval: IAutoMovieMotionInterval,
): IMeasureSource {
  const body: IAutoMovieStagedBody = motion.bodies[number]!;
  return sourceCubics(
    body.rig.coordinates[coordinates[0]!]!.unit,
    [...coordinateKnots(motion, body, coordinates, interval), ...existenceEdges(body)],
    0,
    (second) => {
      const absent = missingBody(body, second, "right");
      if (absent) return absent;
      const sum: Float64Array = new Float64Array(4);
      for (const [term, coordinate] of coordinates.entries())
        coordinateCubic(motion, body, coordinate, second).forEach((
          value,
          power,
        ) => {
          sum[power] = sum[power]! + factors[term]! * value;
        });
      return sum;
    },
    (second) =>
      missingBody(body, second, "left") ??
      coordinates.reduce((sum, coordinate, term) => sum + factors[term]! * coordinateValue(motion, body, coordinate, second, "left"), 0),
  );
}
