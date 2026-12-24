import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import type { IComfortUse } from "./IComfortUse";
import { coordinateCubic } from "./coordinateCubic";
import { coordinateKnots } from "./coordinateKnots";
import { cubicCrossings } from "./cubicCrossings";
import { existenceEdges } from "./existenceEdges";

/**
 * The seconds between which the comfort of every coordinate is one square of one cubic: the
 * knots of the coordinates and where one of them passes from one square to the next.
 */
export function comfortCuts(
  motion: IAutoMovieStagedMotion,
  body: IAutoMovieStagedBody,
  uses: readonly IComfortUse[],
  interval: IAutoMovieMotionInterval,
): readonly number[] {
  const cuts: number[] = [...existenceEdges(body)];
  for (const { coordinate, parts } of uses) {
    const knots: readonly number[] = [...coordinateKnots(motion, body, [coordinate], interval)].sort(
      (a, b) => a - b,
    );
    cuts.push(...knots);
    if (body.coordinates[coordinate]! < 0) continue;
    for (const [index, start] of [interval.start, ...knots].entries()) {
      const cubic: Float64Array = coordinateCubic(
        motion,
        body,
        coordinate,
        start,
      );
      const seconds: number = (knots[index] ?? interval.end) - start;
      for (const { least } of parts.slice(1))
        cuts.push(...cubicCrossings(cubic, seconds, least).map((
        one,
      ) => start + one));
    }
  }
  return cuts;
}
