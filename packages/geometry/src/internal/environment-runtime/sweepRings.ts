import type { IAutoMovieVector2, IAutoMovieVector3 } from "@automovie/interface";

import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import type { IMitredRing } from "../sweep-form/IMitredRing";
import { mitreRings } from "../sweep-form/mitreRings";
import { dot, subtract } from "../vectors/vector3";

/**
 * Carry a section along the path, with X to the right of the way and Y up.
 *
 * Corners are mitred, so both stretches at a corner keep the whole section. The path is
 * straight between its stations, so one ring at each of them holds the walls exactly.
 *
 * @param path Stations that stand apart by more than their weld distance.
 * @param reversed Hears of each station whose corner would be longer than a stretch beside it,
 *   and of each one whose corner runs past the corner before it and folds the stretch between.
 */
export function sweepRings(
  path: readonly IAutoMovieVector3[],
  section: readonly IAutoMovieVector2[],
  reversed?: (station: number) => void,
): IMitredRing[] {
  // Mitred rings count X to the left of the way.
  let sharp: Set<number> | undefined;
  const rings: IMitredRing[] = mitreRings(
    path, section.map(({ x, y }) => ({ x: -x, y })), undefined,
    (station) => (sharp ??= new Set()).add(station),
  );
  if (reversed) {
    const near: number = placeWeldDistance(path);
    for (let i: number = 1; i < rings.length; ++i) {
      const before: readonly IAutoMovieVector3[] = rings[i - 1]!.points;
      const { points, frame } = rings[i]!;
      if (sharp?.has(i) || points.some((point, k) =>
        dot(subtract(point, before[k]!), frame.normal) < -near)) reversed(i);
    }
  }
  return rings;
}
