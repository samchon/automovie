import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { humanPathRunsJoints } from "./humanPathRunsJoints";

/**
 * Locate signed offsets from the rounded joint turns on a measured path.
 * The reference tape records the joint and local offset independently to
 * hundredths of a millimetre. Add those integer readings before conversion.
 */
export function prepareHumanJointStations<Datum extends string>(
  path: Pick<IAutoMovieHumanConicLoft.IFamily, "centres" | "halves">,
  indices: Readonly<Record<Datum, number>>,
): (datum: Datum, distanceMm: number) => number {
  const turns = humanPathRunsJoints(path.centres, path.halves)
    .map((station) => Math.round(100 * station));
  return (datum, distanceMm) => {
    const origin = turns[indices[datum]];
    if (origin === undefined || !Number.isFinite(distanceMm))
      throw new RangeError("Invalid joint station at " + datum);
    return (origin + Math.round(100 * distanceMm)) / 100;
  };
}
