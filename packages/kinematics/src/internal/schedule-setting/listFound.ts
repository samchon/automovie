import type { IPassState } from "../leg-solving/IPassState";
import type { IAskedDuration } from "./IAskedDuration";

/**
 * List every bound that the rounds so far have found, the earliest first.
 *
 * Where stated times exclude some of them the latest one gives way, so the order decides which
 * ones hold.
 */
export function listFound(
  { durations, limits }: Pick<IPassState, "durations" | "limits">,
): readonly IAskedDuration[] {
  return [...durations, ...[...limits.values()].flat()].sort(
    (a, b) => (a.found ?? 0) - (b.found ?? 0),
  );
}
