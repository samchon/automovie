import type {
  IAutoMovieGenerateSurfacePattern,
  IAutoMoviePatternPlacement,
  IAutoMoviePatternPoint,
  IAutoMoviePatternZoneQuantities,
  IAutoMovieSurfacePattern,
  IAutoMovieSurfacePatternResult,
  IAutoMovieSurfacePatternZone,
} from "@automovie/interface";

import { AREA_EPSILON } from "./AREA_EPSILON";
import { canonicalPatternPolygon } from "./canonicalPatternPolygon";
import { layZone } from "./layZone";
import { overlapArea } from "./overlapArea";
import { patternFindings } from "./patternFindings";
import { patternPolygonArea } from "./patternPolygonArea";
import { summarize } from "./summarize";
import { totalQuantities } from "./totalQuantities";
import { validatePattern } from "./validatePattern";

export function generateSurfacePattern(
  props: IAutoMovieGenerateSurfacePattern.IProps,
): IAutoMovieSurfacePatternResult {
  const { pattern }: { pattern: IAutoMovieSurfacePattern } = props;
  const exclusions: IAutoMoviePatternPoint[][] = validatePattern(pattern);
  const regions: IAutoMoviePatternPoint[][] = pattern.zones.map(
    (
      zone: IAutoMovieSurfacePatternZone,
      index: number,
    ): IAutoMoviePatternPoint[] =>
      canonicalPatternPolygon(zone.region, `pattern zone[${index}] region`),
  );
  const placements: IAutoMoviePatternPlacement[] = [];
  const occurrenceIds: Set<string> = new Set();
  const zoneQuantities: IAutoMoviePatternZoneQuantities[] = [];

  pattern.zones.forEach(
    (zone: IAutoMovieSurfacePatternZone, zoneIndex: number): void => {
      const region: IAutoMoviePatternPoint[] = regions[zoneIndex]!;
      for (let other: number = 0; other < zoneIndex; ++other)
        if (overlapArea(region, regions[other]!) > AREA_EPSILON)
          throw new Error(
            `pattern zones "${pattern.zones[other]!.id}" and "${zone.id}" overlap`,
          );
      const start: number = placements.length;
      layZone(pattern, zone, region, exclusions, placements, occurrenceIds);
      zoneQuantities.push(
        summarize(
          zone.id,
          placements.slice(start),
          patternPolygonArea(region) -
            exclusions.reduce(
              (sum: number, exclusion: IAutoMoviePatternPoint[]): number =>
                sum + overlapArea(region, exclusion),
              0,
            ),
        ),
      );
    },
  );

  return {
    id: pattern.id,
    placements,
    quantities: totalQuantities(pattern, placements, zoneQuantities),
    findings: patternFindings(pattern, placements),
  };
}
