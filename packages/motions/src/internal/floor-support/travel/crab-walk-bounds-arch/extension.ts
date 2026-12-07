import type { IAutoMovieAngleRange } from "@automovie/interface";

import type { ICrabWalkBoundsBones } from "../ICrabWalkBoundsBones";

/**
 * How far a bone extends, degrees.
 */
export function extension(
  bone: ICrabWalkBoundsBones["bones"][number],
): number {
  const flexion: IAutoMovieAngleRange | null | undefined =
    bone?.constraint?.flexion;
  return flexion === null || flexion === undefined
    ? 0
    : Math.max(0, -flexion.min);
}
