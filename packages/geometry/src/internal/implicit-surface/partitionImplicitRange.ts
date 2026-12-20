import type { IImplicitWorkRange } from "./IImplicitWorkRange";

/**
 * Partition `[0, count)` into balanced contiguous half-open ranges.
 *
 * Derived from `libigl/include/igl/parallel_for.h` L333-344 (`fef4d6da`,
 * MPL-2.0) and SideFX `UT_ParallelUtil.h` L3843-3852 (`FastWindingNumberForSoups.h`
 * in `libigl@fef4d6da`, MIT). Leading ranges get one extra item each
 * until the remainder is exhausted.
 */
export function partitionImplicitRange(
  count: number,
  maxRanges: number,
  minGrain: number = 1,
): IImplicitWorkRange[] {
  if (count <= 0) return [];
  const grain: number = Math.max(1, Math.floor(minGrain));
  const limit: number = Math.max(1, Math.floor(maxRanges));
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
