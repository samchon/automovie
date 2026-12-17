import type {
  IAutoMoviePatternPlacement,
  IAutoMoviePatternPoint,
  IAutoMoviePlanarRegion,
  IAutoMovieSurfacePattern,
  IAutoMovieSurfacePatternZone,
} from "@automovie/interface";

import { AREA_EPSILON } from "./AREA_EPSILON";
import type { ILatticeRange } from "./ILatticeRange";
import type { IPatternSpan } from "./IPatternSpan";
import { MAX_PATTERN_CELLS } from "./MAX_PATTERN_CELLS";
import { clipPatternPolygon } from "./clipPatternPolygon";
import { latticeRange } from "./latticeRange";
import { overlapArea } from "./overlapArea";
import { patternPolygonArea } from "./patternPolygonArea";
import { punchPatternOutline } from "./punchPatternOutline";
import { spanOf } from "./spanOf";
import { validateCandidate } from "./validateCandidate";
import { variantOf } from "./variantOf";

/*
 * Enumerate one zone's lattice and append every surviving piece.
 */
export function layZone(
  pattern: IAutoMovieSurfacePattern,
  zone: IAutoMovieSurfacePatternZone,
  region: readonly IAutoMoviePatternPoint[],
  exclusions: readonly IAutoMoviePatternPoint[][],
  placements: IAutoMoviePatternPlacement[],
  occurrenceIds: Set<string>,
): void {
  const span: IPatternSpan = spanOf(region);
  const columns: ILatticeRange = latticeRange(
    span.minU,
    span.maxU,
    zone.origin.u,
    zone.period.u,
    zone.reach.u,
  );
  const rows: ILatticeRange = latticeRange(
    span.minV,
    span.maxV,
    zone.origin.v,
    zone.period.v,
    zone.reach.v,
  );
  const cells: number =
    (columns.max - columns.min + 1) * (rows.max - rows.min + 1);
  if (cells < 1 || cells > MAX_PATTERN_CELLS)
    throw new Error(
      `pattern zone "${zone.id}" spans ${cells} lattice cells, above the ${MAX_PATTERN_CELLS} cell limit`,
    );
  const seen: Set<string> = new Set();
  for (let row: number = rows.min; row <= rows.max; ++row)
    for (let column: number = columns.min; column <= columns.max; ++column) {
      const origin: IAutoMoviePatternPoint = {
        u: zone.origin.u + column * zone.period.u,
        v: zone.origin.v + row * zone.period.v,
      };
      for (const candidate of zone.generate({
        column,
        row,
        origin,
        period: { u: zone.period.u, v: zone.period.v },
      })) {
        const outline: IAutoMoviePatternPoint[] = clipPatternPolygon(
          validateCandidate(zone, candidate, origin, seen),
          region,
        );
        const clipped: number = patternPolygonArea(outline);
        if (clipped <= AREA_EPSILON) continue;
        const bites: IAutoMoviePatternPoint[][] = [];
        let removed: number = 0;
        for (const exclusion of exclusions) {
          const bite: number = overlapArea(outline, exclusion);
          if (bite > 0) bites.push(exclusion);
          removed += bite;
        }
        const area: number = clipped - removed;
        if (area <= AREA_EPSILON) continue;
        const punched: boolean = removed > AREA_EPSILON;
        const pieces: IAutoMoviePlanarRegion[] = punchPatternOutline(
          outline,
          punched ? bites : [],
        );
        if (pieces.length === 0) continue;
        const moduleArea: number = candidate.size.u * candidate.size.v;
        const id: string = `${zone.id}/${candidate.id}`;
        if (occurrenceIds.has(id))
          throw new Error(
            `pattern occurrence id "${id}" is ambiguous across zones and modules`,
          );
        occurrenceIds.add(id);
        const boundaryCut: boolean = clipped < moduleArea - AREA_EPSILON;
        placements.push({
          id,
          zone: zone.id,
          module: candidate.id,
          material: zone.material,
          center: { u: candidate.center.u, v: candidate.center.v },
          size: { u: candidate.size.u, v: candidate.size.v },
          rotationDeg: candidate.rotationDeg,
          grainDeg: candidate.grainDeg,
          mirror: candidate.mirror,
          area,
          coverage: area / moduleArea,
          cut:
            boundaryCut && punched
              ? "both"
              : boundaryCut
                ? "boundary"
                : punched
                  ? "exclusion"
                  : "none",
          variant: variantOf(pattern, id),
          outline,
          pieces,
          punchedArea: punched ? removed : 0,
        });
      }
    }
}
