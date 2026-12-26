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
  const posed: readonly Pick<IAutoMovieResolvedSpan, "unknowns">[] = spans.filter((one) =>
    one.violations.some((index: number): boolean => !isRateLimit(checked.violations[index]!)));
  return violations.filter((one, index) =>
    needsTime(one) && !posed.some(({ unknowns }) => unknowns.some(
      ({ body, coordinates: open }) => one.bodies.includes(body) && open.includes(coordinates[index]!),
    )));
}
