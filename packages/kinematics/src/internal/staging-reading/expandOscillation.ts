import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieStagingKeys, IAutoMovieStagingValue } from "@automovie/interface";

import { MAX_CYCLE_PASSES } from "./MAX_CYCLE_PASSES";

/**
 * State each extremum once on the original clock. Eased keys then own the
 * movement, limits and interruptions just as for a hand-written sequence.
 * On a fault keep the authored keys without repeating them.
 */
export function expandOscillation(
  source: IAutoMovieStagingKeys,
  report: AutoMovieGeometryRigReadingOperations.IReadingReport,
  path: AutoMovieGeometryRigReadingOperations.ReadingPath,
): IAutoMovieStagingKeys {
  const { oscillation, ...plain } = source;
  if (oscillation === undefined) return source;
  const { period, cycles, retention, settle } = oscillation;
  const before: number = report.errors.length;
  const field: AutoMovieGeometryRigReadingOperations.ReadingPath = [...path, "oscillation"];
  AutoMovieGeometryRigReadingOperations.checkNumber(report, [...field, "period"], period, { above: 0, unit: "s" });
  AutoMovieGeometryRigReadingOperations.checkNumber(report, [...field, "cycles"], cycles, { least: 1, most: MAX_CYCLE_PASSES, whole: true });
  AutoMovieGeometryRigReadingOperations.checkNumber(report, [...field, "retention"], retention, { above: 0, most: 1 });
  const first: IAutoMovieStagingKeys.IKey | undefined = source.keys[0];
  if (source.keys.length !== 1)
    conflict(["keys"], "One initial key", "An oscillation supplies all subsequent keys.");
  if (source.pace.type !== "eased" || (source.pace.passes !== undefined && source.pace.passes !== 1))
    conflict(["pace"], "An eased pace ending at rest", "Each half-period ends at an extremum.");
  if (!first) return plain;
  const { at, values } = first;
  for (const [index, value] of values.entries())
    if (typeof value.value !== "number" || value.rate !== undefined || value.incoming !== undefined)
      conflict(["keys", 0, "values", index], "A literal excursion without a rate or incoming value",
        "An oscillation starts at rest and repeats the same initial excursion with the stated retention.");
  if (at.type === "between" || typeof at.offset === "object") {
    conflict(["keys", 0, "at"], "A named instant or edge with a literal offset",
      "Every extremum counts fixed seconds from the first key.");
    return plain;
  }
  if (report.errors.length !== before) return plain;
  const start: number = at.offset ?? 0;
  const half: number = period / 2;
  const keys: IAutoMovieStagingKeys.IKey[] = [];
  const ratio: number = -Math.sqrt(retention);
  let previous: number = -Infinity;
  let extrema: readonly IAutoMovieStagingValue[] = values.map((one) => ({ ...one, rate: 0 }));
  for (let i = 0; i <= 2 * cycles; ++i) {
    // Rounding can merge adjacent extrema, and multiplying the period can overflow.
    const offset: number = i === 0 ? start : start + half * i;
    if (offset <= previous || offset === Infinity) {
      conflict(["oscillation", "period"], "Distinct representable extrema",
        "The period and offset do not give a distinct staging second for each extremum.");
      return plain;
    }
    if (i > 0) {
      const final: boolean = settle === true && i === 2 * cycles;
      extrema = extrema.map((one) => ({ ...one, value: final ? 0 : (one.value as number) * ratio }));
    }
    keys.push({ at: i === 0 ? at : { ...at, offset }, values: extrema });
    previous = offset;
  }
  return { ...plain, keys };

  function conflict(place: AutoMovieGeometryRigReadingOperations.ReadingPath, expected: string, reason: string): void {
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      kind: "conflict", segments: [...path, ...place], expected, reason,
      fix: "State one starting extremum or write the keys separately.",
    });
  }
}
