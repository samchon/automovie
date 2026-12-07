
import type { ISockProbe } from "./ISockProbe";

/** The distinct slots a set of solids reads, ascending. */
export function slotsOf(probes: readonly ISockProbe[]): number[] {
  return [...new Set(probes.map(({ slot }): number => slot))].sort(
    (a, b): number => a - b,
  );
}
