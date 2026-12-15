import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

import type { AutoMovieCoreMotionPath } from "../../motion/trajectory/AutoMovieCoreMotionPath";
import type { IStop } from "./IStop";
import { prepareRefine } from "./prepareRefine";
import { prepareStop } from "./prepareStop";

/**
 * The route's knots, halved between until the quarters lie on the chord
 * within the position refinement, which an inflection at the middle cannot
 * pass.
 */
export function route(
  plan: IAutoMovieMotionTrajectory.IPlan,
  sampleAt: (distance: number) => AutoMovieCoreMotionPath.ISample,
): IStop[] {
  const distances: number[] = [
    0,
    ...plan.knots.map((time: number): number => plan.at(time).distance),
    plan.length,
  ]
    .sort((a: number, b: number): number => a - b)
    .filter(
      (distance, index, sorted): boolean =>
        index === 0 || distance !== sorted[index - 1],
    );
  const stopAt: (distance: number) => IStop = prepareStop(sampleAt);
  const refine: (from: IStop, to: IStop) => IStop[] = prepareRefine(stopAt);
  const stops: IStop[] = [stopAt(distances[0]!)];
  for (let i: number = 1; i < distances.length; ++i)
    stops.push(...refine(stops[stops.length - 1]!, stopAt(distances[i]!)));
  return stops;
}
