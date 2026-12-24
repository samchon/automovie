import type { IAutoMovieHeightRule } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { prepareGradedGround } from "../graded-ground/prepareGradedGround";
import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import { closestPreparedSegmentPoints } from "../segment-geometry/closestPreparedSegmentPoints";
import { prepareClosestSegment } from "../segment-geometry/prepareClosestSegment";
import { compareCodeUnits } from "../text-order/compareCodeUnits";

// The prepared cut and fill give the limiting heights from an entire bed.
// Include edge witnesses: a crossing can have every corner outside the other bed.
// Each pair of features is told once, by the greatest step between them.
export function terrainGrades(
  rule: IAutoMovieHeightRule.IGraded,
  ids: string[],
  tell: (reason: string) => void,
): void {
  const steps = new Map<string, { a: string; b: string; difference: number }>();
  const beds = prepareGradedGround(rule).beds.map((bed) => ({
    bed,
    edges: bed.polygon.map((p, i) =>
      prepareClosestSegment(
        { ...p, y: 0 },
        { ...bed.polygon[(i + 1) % bed.polygon.length]!, y: 0 },
      ),
    ),
  }));
  const eps = placeWeldDistance(beds.flatMap(({ bed }) =>
    [...bed.polygon, { x: bed.reach.lowest, z: bed.reach.highest }]));
  for (const [i, a] of beds.entries()) for (let j = 0; j < i; ++j) {
    const b = beds[j]!;
    const gap = hypotBinary64(a.bed.reach.x - b.bed.reach.x, a.bed.reach.z - b.bed.reach.z) -
      a.bed.reach.radius - b.bed.reach.radius - a.bed.margin - b.bed.margin;
    if (gap > 0 && Math.max(a.bed.reach.highest - b.bed.reach.lowest, b.bed.reach.highest - a.bed.reach.lowest)
      <= gap * Math.min(a.bed.cut.rate, a.bed.fill.rate, b.bed.cut.rate, b.bed.fill.rate)) continue;
    for (const p of a.bed.polygon) inspect(i, j, p);
    for (const p of b.bed.polygon) inspect(j, i, p);
    for (const first of a.edges) for (const second of b.edges) {
      const { pointA, pointB } = closestPreparedSegmentPoints(first, second);
      inspect(i, j, pointA);
      inspect(j, i, pointB);
    }
  }
  for (const { a, b, difference } of steps.values())
    tell("Grades " + a + " and " + b + " differ by " + difference + " m");

  function inspect(
    i: number,
    j: number,
    p: IAutoMovieHeightRule.IBedCorner,
  ): void {
    const a = beds[i]!.bed;
    const b = beds[j]!.bed;
    const y = a.plane(p.x, p.z).value;
    const difference = Math.max(
      y - b.cut.at(p.x, p.z).value,
      b.fill.at(p.x, p.z).value - y,
    );
    const names: [string, string] = [ids[i]!, ids[j]!];
    const key: string = JSON.stringify([...names].sort(compareCodeUnits));
    if (difference > Math.max(eps, steps.get(key)?.difference ?? 0))
      steps.set(key, { a: names[0], b: names[1], difference });
  }
}
