import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { RATE as HUMAN_CONTACT_WINDOW_RATE } from "./RATE";
import { THRESHOLD as HUMAN_CONTACT_WINDOW_THRESHOLD } from "./THRESHOLD";
import { FILTER as HUMAN_CONTACT_WINDOW_FILTER } from "./FILTER";

/**
 * The contact states of one toe path sampled at `RATE`: the source's
 * velocity, threshold and median filter.
 */
export function contacts(points: readonly IAutoMovieVector3[]): boolean[] {
  const n: number = points.length;
  const velocities: IAutoMovieVector3[] = points.map(
    (point: IAutoMovieVector3, sample: number): IAutoMovieVector3 =>
      sample === 0 || sample === n - 1
        ? point
        : AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.scale(
              AutoMovieEngineVector3.subtract(points[sample + 1]!, point),
              0.5 * HUMAN_CONTACT_WINDOW_RATE,
            ),
            AutoMovieEngineVector3.scale(
              AutoMovieEngineVector3.subtract(point, points[sample - 1]!),
              0.5 * HUMAN_CONTACT_WINDOW_RATE,
            ),
          ),
  );
  // Four samples put index 3 at the endpoint. Establish its velocity
  // before the start's extrapolation, which reads that index as velocity.
  velocities[n - 1] = AutoMovieEngineVector3.add(
    velocities[n - 2]!,
    AutoMovieEngineVector3.subtract(velocities[n - 2]!, velocities[n - 3]!),
  );
  velocities[0] = AutoMovieEngineVector3.subtract(
    velocities[1]!,
    AutoMovieEngineVector3.subtract(velocities[3]!, velocities[2]!),
  );
  const raw: boolean[] = velocities.map(
    (velocity: IAutoMovieVector3): boolean =>
      AutoMovieEngineVector3.length(velocity) < HUMAN_CONTACT_WINDOW_THRESHOLD,
  );
  const before: number = Math.floor(HUMAN_CONTACT_WINDOW_FILTER / 2);
  const after: number = Math.floor((HUMAN_CONTACT_WINDOW_FILTER - 1) / 2);
  const filtered: boolean[] = raw.map((_: boolean, sample: number): boolean => {
    let on: number = 0;
    for (let k: number = sample - before; k <= sample + after; k++)
      if (raw[Math.min(n - 1, Math.max(0, k))]) on++;
    return on >= HUMAN_CONTACT_WINDOW_FILTER - before;
  });
  return filtered;
}
