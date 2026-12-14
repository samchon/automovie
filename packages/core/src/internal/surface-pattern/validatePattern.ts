import type {
  IAutoMoviePatternExclusion,
  IAutoMoviePatternPoint,
  IAutoMovieSurfacePattern,
  IAutoMovieSurfacePatternZone,
} from "@automovie/interface";

import { positive } from "../geometry-admission/positive";
import { AREA_EPSILON } from "./AREA_EPSILON";
import { atLeast } from "./atLeast";
import { canonicalPatternPolygon } from "./canonicalPatternPolygon";
import { overlapArea } from "./overlapArea";

/*
 * Check the declaration's own fields and canonicalize its exclusions.
 */
export function validatePattern(
  pattern: IAutoMovieSurfacePattern,
): IAutoMoviePatternPoint[][] {
  if (pattern.zones.length === 0)
    throw new Error("a surface pattern needs at least one zone");
  atLeast(pattern.joint, 0, "pattern joint");
  atLeast(pattern.jointTolerance, 0, "pattern joint tolerance");
  atLeast(pattern.adjacency, 0, "pattern adjacency");
  if (pattern.minimumPiece <= 0 || pattern.minimumPiece > 1)
    throw new Error("pattern minimum piece must be in (0, 1]");
  if (pattern.grainToleranceDeg !== null)
    atLeast(pattern.grainToleranceDeg, 0, "pattern grain tolerance");
  if (pattern.seed < 0) throw new Error("pattern seed must be >= 0");
  if (pattern.variants < 1) throw new Error("pattern variants must be >= 1");

  const zoneIds: Set<string> = new Set();
  pattern.zones.forEach((zone: IAutoMovieSurfacePatternZone): void => {
    if (zoneIds.has(zone.id))
      throw new Error(`pattern zone id "${zone.id}" must be unique`);
    zoneIds.add(zone.id);
    positive(zone.period.u, `pattern zone "${zone.id}" period u`);
    positive(zone.period.v, `pattern zone "${zone.id}" period v`);
    positive(zone.reach.u, `pattern zone "${zone.id}" reach u`);
    positive(zone.reach.v, `pattern zone "${zone.id}" reach v`);
  });

  const exclusionIds: Set<string> = new Set();
  const exclusions: IAutoMoviePatternPoint[][] = pattern.exclusions.map(
    (exclusion: IAutoMoviePatternExclusion): IAutoMoviePatternPoint[] => {
      if (exclusionIds.has(exclusion.id))
        throw new Error(
          `pattern exclusion id "${exclusion.id}" must be unique`,
        );
      exclusionIds.add(exclusion.id);
      return canonicalPatternPolygon(
        exclusion.polygon,
        `pattern exclusion "${exclusion.id}" polygon`,
      );
    },
  );
  for (let left: number = 0; left < exclusions.length; ++left)
    for (let right: number = left + 1; right < exclusions.length; ++right)
      if (overlapArea(exclusions[left]!, exclusions[right]!) > AREA_EPSILON)
        throw new Error(
          `pattern exclusions "${pattern.exclusions[left]!.id}" and "${pattern.exclusions[right]!.id}" overlap`,
        );
  return exclusions;
}
