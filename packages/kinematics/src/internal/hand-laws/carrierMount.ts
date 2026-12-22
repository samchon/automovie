import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IBodyMount } from "../body-solve/IBodyMount";

/** The bone that a prop hangs from at a film second, through any props between, null for one that no body carries. */
export function carrierMount(custody: readonly Reader.ICustody[], prop: string, second: number): IBodyMount | null {
  const row = custody.filter((item) => item.prop === prop && !item.moving &&
    item.interval.start <= second && second <= item.interval.end).at(-1);
  return !row ? null : row.bone ? { performer: row.carrier, bone: row.bone } : carrierMount(custody, row.carrier, second);
}
