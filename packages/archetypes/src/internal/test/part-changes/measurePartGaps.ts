import type { IAutoMoviePhysicalShape } from "@automovie/interface";
import { AutoMoviePhysicsClearancePreparing, AutoMoviePhysicsClearanceReading } from "@automovie/physics";

import type { IPartProducts } from "./IPartProducts";

/** One measured gap between two physical parts at rest. */
export interface IPartGap {
  readonly a: string;
  readonly b: string;
  /** Metres between their surfaces, negative for a depth. */
  readonly distance: number | null;
  /** Whether the number is the distance itself, up to binary64 rounding. */
  readonly exact: boolean;
  readonly reason?: string;
}

/** The result of measuring all requested rest gaps. */
export interface IPartGapReading {
  readonly success: boolean;
  readonly gaps: readonly IPartGap[];
  readonly reasons: readonly string[];
}

/**
 * Measure the actual rest separation of named parts through Physics' public clearance reader.
 *
 * Contact points alone do not establish a gap; this asks the prepared solids for their signed
 * distance. An unavailable or non-exact reading is reported explicitly and never replaced by
 * zero.
 */
export function measurePartGaps(
  solids: Readonly<Record<string, readonly IAutoMoviePhysicalShape[]>>,
  pairs: readonly (readonly [string, string])[],
): IPartGapReading {
  const parts = [...new Set(pairs.flat())];
  const index = new Map(parts.map((part, i) => [part, i]));
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: parts.map((part) => ({
      parent: -1,
      line: null,
      solids: solids[part] ?? [],
    })),
  });
  if (!prepared.success)
    return {
      success: false,
      gaps: pairs.map(([a, b]) => ({ a, b, distance: null, exact: false, reason: "preparation failed" })),
      reasons: prepared.errors.map((error) => error.reason),
    };
  const places = new Float64Array(parts.length * 7);
  for (let i = 0; i < parts.length; ++i) places[7 * i + 6] = 1;
  const reading = AutoMoviePhysicsClearanceReading.read({
    bodies: prepared.value,
    places,
    pairs: pairs.map(([a, b]) => ({
      a: index.get(a)!,
      b: index.get(b)!,
      type: "apart" as const,
      gap: 0,
    })),
  });
  const reasons = reading.success ? [] : reading.errors.map((error) => error.reason);
  const values = reading.value ?? [];
  return {
    success: reading.success,
    reasons,
    gaps: pairs.map(([a, b], i) => {
      const one = values[i];
      return one === null || one === undefined
        ? { a, b, distance: null, exact: false, reason: reasons.join("; ") || "unavailable" }
        : { a, b, distance: one.distance, exact: one.exact };
    }),
  };
}

/** The measured gap of one pair, or null when the reader could not measure it. */
export function gapOf(
  gaps: readonly IPartGap[],
  a: string,
  b: string,
): number | null {
  const found = gaps.find((gap) =>
    (gap.a === a && gap.b === b) || (gap.a === b && gap.b === a));
  return found?.exact === true ? found.distance : null;
}

export type PartGap = IPartGap;
export type PartSolids = IPartProducts["solids"];
