import type { IDurationDomain } from "./IDurationDomain";
import type { ITimed } from "./ITimed";
import type { ITimingFailure } from "./ITimingFailure";

/**
 * Find the first common time, retaining every open exclusion.
 *
 * Ruckig 14c9814f include/ruckig/block.hpp:134–145 and
 * calculator_target.hpp:126–176, test/test_target.cpp:405–434.
 * Sorting holes by their left end permits one scan. A hole containing the
 * candidate excludes all earlier candidates up to its right endpoint.
 * A fixed time has equal extrema. Phase coupling needs a different solve.
 */
export function commonDuration(
  domains: readonly IDurationDomain[],
  mode: "time" | "phase" = "time",
): ITimed<number> | ITimingFailure {
  if (mode !== "time") return { success: false, type: "service", index: -1 };
  if (!domains.length) return { success: false, type: "input", index: -1 };
  let start: number = 0;
  let last: number = Infinity;
  let limiting: number = -1;
  const holes: (readonly [number, number])[] = [];
  for (let index: number = 0; index < domains.length; index++) {
    const { minimum, maximum, blocked } = domains[index];
    if (
      !Number.isFinite(minimum) || minimum < 0 ||
      (maximum !== undefined && (!Number.isFinite(maximum) || maximum < minimum))
    ) return { success: false, type: "input", index };
    start = Math.max(start, minimum);
    if (maximum !== undefined && maximum < last) {
      last = maximum;
      limiting = index;
    }
    for (const [a, b] of blocked ?? []) {
      if (!(a >= 0 && a < b && Number.isFinite(b)))
        return { success: false, type: "input", index };
      holes.push([a, b]);
    }
  }
  holes.sort(([a], [b]): number => a - b);
  for (const [left, right] of holes) {
    if (left >= start) break;
    if (right > start) start = right;
  }
  return start <= last
    ? { success: true, value: start }
    : { success: false, type: "timing", index: limiting };
}
