import type { IAutoMovieResolvedSpan } from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { ILook } from "../leg-solving/ILook";
import { isRateLimit } from "../schedule-setting/isRateLimit";
import { needsTime } from "../schedule-setting/needsTime";

/**
 * List the limits of speed and acceleration that ask for more time whatever is corrected.
 *
 * Every way through the solved poses passes them, and no correction gives their coordinate other poses:
 * a span opens it for no miss of a place or a value. One that opens it for a quick cubic alone goes through
 * the same poses. More time moves all later seconds, so what would be corrected before it is given would
 * be thrown away.
 */
export function askBefore(
  { checked, timing: { violations, coordinates } }: Pick<ILook, "timing"> & {
    readonly checked: { readonly violations: readonly Pick<AutoMovieKinematicsBaseChecking.IViolation, "of">[] };
  },
  spans: readonly Pick<IAutoMovieResolvedSpan, "unknowns" | "violations">[],
): readonly AutoMovieKinematicsBaseChecking.IViolation[] {
  // The fault interval can be shorter than its cubic. Both ends of that cubic count
  // even if the second at which a pose moves falls outside the reported fault.
  const posed = new Map<number, Set<number>>();
  for (const span of spans) {
    if (
      !span.violations.some((index) => !isRateLimit(checked.violations[index]!))
    )
      continue;
    for (const { body, coordinates: open } of span.unknowns) {
      let joined = posed.get(body);
      if (joined === undefined) posed.set(body, joined = new Set());
      for (const coordinate of open) joined.add(coordinate);
    }
  }
  return violations.filter((one, index) => needsTime(one) &&
    !one.bodies.some((body) => posed.get(body)?.has(coordinates[index]!)));
}
