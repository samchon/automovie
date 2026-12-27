import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";

import type { IHumanFaceSideStations } from "./IHumanFaceSideStations";

/**
 * How far a place lies between the corners of the mouth: 1 over the middle of the lips and 0 from
 * the corners on, where one skin joins both lips.
 *
 * @param out Distance from the median plane, metres.
 * @param full Share of the way from the median plane to the corner up to which it stays 1.
 */
export function centreHumanLip(
  out: number,
  { cheilion }: IHumanFaceSideStations,
  full: number,
): number {
  return AutoMovieGeometryUnitStepOperations.smoothstepBetween(
    cheilion[2],
    full * cheilion[2],
    out,
  );
}
