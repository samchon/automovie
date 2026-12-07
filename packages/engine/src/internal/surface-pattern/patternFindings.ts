import type {
  IAutoMoviePatternFinding,
  IAutoMoviePatternPlacement,
  IAutoMovieSurfacePattern,
} from "@automovie/interface";

import { bucketKey } from "./bucketKey";
import { COVERAGE_EPSILON } from "./COVERAGE_EPSILON";
import { judgePair } from "./judgePair";

export function patternFindings(
  pattern: IAutoMovieSurfacePattern,
  placements: readonly IAutoMoviePatternPlacement[],
): IAutoMoviePatternFinding[] {
  const findings: IAutoMoviePatternFinding[] = [];
  for (const placement of placements) {
    if (placement.coverage < pattern.minimumPiece - COVERAGE_EPSILON)
      findings.push({
        kind: "sliver",
        occurrences: [placement.id],
        measured: placement.coverage,
        limit: pattern.minimumPiece,
        detail: `occurrence "${placement.id}" survives at ${placement.coverage} of a module, below the ${pattern.minimumPiece} minimum piece`,
      });
    if (placement.punchedArea > 0)
      findings.push({
        kind: "unsupported-piece",
        occurrences: [placement.id],
        measured: placement.punchedArea,
        limit: 0,
        detail: `occurrence "${placement.id}" is cut by an exclusion, so its true piece is the outline minus that area; the convex procedural kernel has no boolean difference and cannot build it`,
      });
  }
  if (placements.length === 0) return findings;

  let largest: number = 0;
  for (const placement of placements)
    largest = Math.max(
      largest,
      Math.sqrt(
        placement.size.u * placement.size.u +
          placement.size.v * placement.size.v,
      ),
    );
  const cellSize: number = largest + pattern.adjacency;
  const buckets: Map<string, number[]> = new Map();
  placements.forEach(
    (placement: IAutoMoviePatternPlacement, index: number): void => {
      const key: string = bucketKey(placement, cellSize, 0, 0);
      const bucket: number[] | undefined = buckets.get(key);
      if (bucket === undefined) buckets.set(key, [index]);
      else bucket.push(index);
    },
  );
  placements.forEach(
    (placement: IAutoMoviePatternPlacement, index: number): void => {
      const partners: Set<number> = new Set();
      for (let du: number = -1; du <= 1; ++du)
        for (let dv: number = -1; dv <= 1; ++dv)
          for (const candidate of buckets.get(
            bucketKey(placement, cellSize, du, dv),
          ) ?? [])
            if (candidate > index) partners.add(candidate);
      for (const partner of [...partners].sort(
        (left: number, right: number): number => left - right,
      ))
        judgePair(pattern, placement, placements[partner]!, findings);
    },
  );
  return findings;
}
