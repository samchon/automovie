import type { AutoMovieCompilerSide, IAutoMovieStagedMotion } from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { IStages } from "../staged/IStages";
import { resolveTimedSpanAt } from "./resolveTimedSpanAt";

/** Locate the active timed span for one side of a staging second. */
export function selectTimedSpan(
  spans: readonly IStages.ISpan[],
  second: number,
  side?: AutoMovieCompilerSide,
): IStages.ISpan | null {
  return resolveTimedSpanAt(spans, second, side);
}

/** Locate the active timed layout for one side of a staging second. */
export function selectTimedLayout(
  spans: readonly IStages.ISpan[],
  second: number,
  side?: AutoMovieCompilerSide,
): IStages.ILayout | null {
  return selectTimedSpan(spans, second, side)?.layout ?? null;
}

/** Whether any timed span selects a layout at all. */
export function hasTimedLayout(spans: readonly IStages.ISpan[]): boolean {
  return spans.some((span) => span.layout !== null);
}

/**
 * Canonical timed choices that address one of several ground bodies of a scene.
 *
 * A scene draws one environment declaration, so a state that targets one of
 * several matching ground bodies cannot be represented without silently
 * dropping the other bodies' state. Unrelated roots, empty rows and ambiguous
 * declaration-id aliases are not reported here; the compiler already reports
 * ambiguous aliases.
 */
export function multiGroundStateIssues(
  binding: Pick<IBinding, "staging">,
  motion: Pick<IAutoMovieStagedMotion, "environmentStates">,
): readonly {
  readonly key: string;
  readonly root: string;
  readonly grounds: readonly string[];
  readonly from: number;
}[] {
  const grounds: readonly string[] = [...binding.staging.grounds];
  if (grounds.length <= 1) return [];
  const states = motion.environmentStates;
  if (!states?.length) return [];
  const seen: Set<string> = new Set();
  const issues: {
    readonly key: string;
    readonly root: string;
    readonly grounds: readonly string[];
    readonly from: number;
  }[] = [];
  for (const state of states) {
    if (state === null || typeof state !== "object") continue;
    const choices = state.choices;
    if (choices === null || typeof choices !== "object") continue;
    for (const key of Object.keys(choices)) {
      if (seen.has(key)) continue;
      let occurrence: unknown;
      try {
        occurrence = JSON.parse(key);
      } catch {
        continue;
      }
      if (!Array.isArray(occurrence) || occurrence.length === 0 ||
        !occurrence.every((segment): boolean => typeof segment === "string")) continue;
      const root: string = occurrence[0] as string;
      if (!binding.staging.grounds.has(root)) continue;
      const row = choices[key];
      if (row === null || typeof row !== "object" || Object.keys(row).length === 0) continue;
      seen.add(key);
      issues.push({ key, root, grounds, from: state.from });
    }
  }
  return issues;
}
