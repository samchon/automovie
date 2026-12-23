import type { IAutoMovieExportOutcome } from "@automovie/interface";

import type { ExportFieldRules } from "./ExportFieldRules";
import type { IExportFieldRule } from "./IExportFieldRule";

/** One outcome for each address whose fields have an effect the file cannot hold. */
export function reportExportFields<T extends object>(
  record: T,
  rules: ExportFieldRules<T>,
  source: readonly string[],
): IAutoMovieExportOutcome[] {
  const outcomes: Map<string, IAutoMovieExportOutcome> = new Map();
  for (const field of Object.keys(rules) as (keyof T)[]) {
    const rule: IExportFieldRule<NonNullable<T[keyof T]>> | null = rules[field];
    const value: T[keyof T] | null | undefined = record[field];
    if (
      rule === null ||
      value === undefined ||
      value === null ||
      rule.neutral(value)
    )
      continue;
    const key: string = JSON.stringify(rule.path);
    if (outcomes.has(key)) continue;
    outcomes.set(key, {
      source: [...source, ...rule.path],
      feature: rule.feature,
      status: "unsupported",
      destination: null,
      evidence: [{ type: "unknown", metric: null, reason: rule.reason }],
    });
  }
  return [...outcomes.values()];
}
