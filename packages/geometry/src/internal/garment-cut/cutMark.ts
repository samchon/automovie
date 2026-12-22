import type { ICutRun } from "./ICutRun";

/** Give a run a station at a share of its length, unless it has one there. */
export function cutMark({ stations, length }: Pick<ICutRun, "stations" | "length">, share: number): void {
  for (const t of stations.keys())
    if (Math.abs(t - share) * length <= 2e-12) return;
  stations.set(share, { index: -1 });
}
