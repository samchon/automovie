import type { IAutoMovieHeightRule } from "@automovie/interface";

import type { prepareTerrainGrades } from "./prepareTerrainGrades";

type ITerrainRouteSegment = ReturnType<
  typeof prepareTerrainGrades
>["paths"][number]["segments"][number];

/**
 * Bounds centerline slope using the derivative of each crossed cell's
 * quadratic along the segment.
 */
export function measureTerrainRouteGrade(
  segment: ITerrainRouteSegment,
  rule: IAutoMovieHeightRule,
  height: (x: number, z: number) => number,
): number {
  const { from, to, length } = segment;
  const dx: number = to.x - from.x;
  const dz: number = to.z - from.z;
  const cuts: number[] = [0, 1];
  if (rule.kind === "heightfield") {
    addAxisCuts(cuts, from.x, to.x, rule.originX, rule.spacingX);
    addAxisCuts(cuts, from.z, to.z, rule.originZ, rule.spacingZ);
  }
  const times: number[] = [...cuts].sort(
    (a: number, b: number): number => a - b,
  );
  function evaluate(t: number): number {
    return height(from.x + dx * t, from.z + dz * t);
  }
  let max: number = 0;
  for (let index: number = 0; index + 1 < times.length; index += 1) {
    const start: number = times[index]!;
    const end: number = times[index + 1]!;
    const low: number = evaluate(start);
    const middle: number = evaluate((start + end) / 2);
    const high: number = evaluate(end);
    const run: number = length * (end - start);
    const near: number = 4 * (middle - low) - (high - low);
    const far: number = 4 * (high - middle) - (high - low);
    max = Math.max(max, Math.abs(near / run), Math.abs(far / run));
  }
  return max;
}

/** Inserts distinct lattice boundaries strictly inside the segment. */
function addAxisCuts(
  cuts: number[],
  from: number,
  to: number,
  origin: number,
  spacing: number,
): void {
  const lower: number = Math.min(from, to);
  const upper: number = Math.max(from, to);
  for (
    let index: number = Math.floor((lower - origin) / spacing) + 1;
    index < Math.ceil((upper - origin) / spacing);
    index += 1
  ) {
    const t: number = (origin + index * spacing - from) / (to - from);
    if (0 < t && t < 1 && !cuts.includes(t)) cuts.push(t);
  }
}
