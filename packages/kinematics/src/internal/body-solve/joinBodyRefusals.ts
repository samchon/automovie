import type { IBodyRefusal } from "./IBodyRefusal";
import type { IBodySite } from "./IBodySite";

/**
 * Tell one refusal for each run of refused sites, with the witness of the one
 * that misses most. A run is infeasible only where each of its sites is.
 *
 * @param sites All sites, increasing in time.
 */
export function joinBodyRefusals(sites: readonly Pick<IBodySite, "time" | "refused">[]): IBodyRefusal[] {
  const runs: { readonly start: number; end: number; worst: IBodySite.IRefused; proven: boolean }[] = [];
  let open: typeof runs[number] | null = null;
  for (const { time, refused } of sites) {
    if (!refused) {
      open = null;
      continue;
    }
    const proven: boolean = refused.refusal.termination === "infeasible";
    if (open) {
      open.end = time;
      open.proven &&= proven;
      if (refused.violation > open.worst.violation) open.worst = refused;
    } else runs.push(open = { start: time, end: time, worst: refused, proven });
  }
  return runs.map(({ start, end, worst: { refusal: { witness } }, proven }) => ({
    termination: proven ? "infeasible" : "exhausted", witness: { ...witness, interval: { start, end } } }));
}
