import type { IImplicitWorkRange } from "./IImplicitWorkRange";

/**
 * Partition `[0, count)` into balanced contiguous half-open ranges for
 * deterministic parallel execution.
 *
 * Derived from `libigl/include/igl/parallel_for.h` L333-344 (`fef4d6da`,
 * MPL-2.0) and SideFX `UT_ParallelUtil.h` L3843-3852 (`FastWindingNumberForSoups.h`
 * in `libigl@fef4d6da`, MIT): at most `workers` chunks are created, respecting
 * an optional `minGrain` floor so small ranges stay serial, and the remainder
 * items distribute one each to the leading chunks so every chunk differs in
 * length by at most one. Because ranges are disjoint, ordered and cover
 * `[0, count)` exactly, concatenating per-chunk outputs in chunk index order
 * matches serial execution regardless of completion order.
 */
export function partitionImplicitRange(
  count: number,
  workers: number,
  minGrain: number = 1,
): IImplicitWorkRange[] {
  if (count <= 0) return [];
  const grain: number = Math.max(1, Math.floor(minGrain));
  const limit: number = Math.max(1, Math.floor(workers));
  if (limit <= 1 || count <= grain) return [{ start: 0, end: count }];
  const maxByGrain: number = Math.max(1, Math.floor(count / grain));
  const jobs: number = Math.max(1, Math.min(count, limit, maxByGrain));
  const base: number = Math.floor(count / jobs);
  const rem: number = count % jobs;
  const ranges: IImplicitWorkRange[] = new Array<IImplicitWorkRange>(jobs);
  for (let t: number = 0; t < jobs; ++t) {
    const start: number = t * base + Math.min(t, rem);
    const end: number = start + base + (t < rem ? 1 : 0);
    ranges[t] = { start, end };
  }
  return ranges;
}
