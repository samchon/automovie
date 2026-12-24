import type {
  IAutoMovieResolvedMass,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readLevelNumbers } from "./readLevelNumbers";

/** Read the centre of a movement at a second, in world axes, metres. Outside the movement it is that at its nearest end. */
export function readMassPlace(
  masses: readonly IAutoMovieResolvedMass[],
  second: number,
): IAutoMovieVector3 {
  const { interval, rate, centre } = (masses.find((one) => second <= one.interval.end) ??
    masses[masses.length -
    1])!;
  const [x, y, z] = [0, 6, 12].map((first) =>
    Array.from(centre.subarray(first, first + 6)),
  );
  return readLevelNumbers(
    { x: x!, y: y!, z: z! },
    rate,
    Math.min(Math.max(second, interval.start), interval.end) - interval.start,
  );
}
