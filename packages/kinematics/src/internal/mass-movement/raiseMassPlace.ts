import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IMassWant } from "./IMassWant";

/**
 * Bring the height of a place to what its level place leaves open of what is wanted.
 *
 * The strongest decide it. Among equals it is the height with the least weighted squares.
 */
export function raiseMassPlace(
  place: IAutoMovieVector3,
  wants: readonly IMassWant[],
): IAutoMovieVector3 {
  const rows = wants.flatMap(({ rank, weight, along }) =>
    along
      .filter(({ direction }) => Math.abs(direction.y) > LEVEL)
      .map((one) => ({ rank, weight, ...one })),
  );
  const strongest: number = Math.min(...rows.map(({ rank }) => rank));
  let [gained, size]: [number, number] = [0, 0];
  for (const { rank, weight, direction, place: wanted } of rows) {
    if (rank !== strongest) continue;
    gained += weight * direction.y * (wanted - AutoMovieGeometryVector3.dot(direction, place));
    size += weight * direction.y * direction.y;
  }
  return size > 0 ? { ...place, y: place.y + gained / size } : place;
}

/** Upright part of a direction below which the height does nothing for it. */
const LEVEL: number = 1e-6;
