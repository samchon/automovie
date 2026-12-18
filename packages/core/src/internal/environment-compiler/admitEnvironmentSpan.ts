import type { IAutoMovieEnvironmentSpan } from "@automovie/interface";

import type { IEnvironmentFinding } from "./IEnvironmentFinding";
import { admitEnvironmentNumber } from "./admitEnvironmentNumber";

/**
 * Whether a stated span holds; reports each part that does not.
 *
 * A span with `apart` lies before or after the point it aligns to, so its own
 * point must be its start or its end, not its middle.
 *
 * @param path Where the content states the span, such as `pieces.chair.relation.along`.
 * @param span The span; nothing to check when absent.
 * @param report Takes the findings.
 */
export function admitEnvironmentSpan(
  path: string,
  span: IAutoMovieEnvironmentSpan | undefined,
  report: (finding: IEnvironmentFinding) => void,
): boolean {
  if (span === undefined) return true;
  const alignment = (field: "align" | "own"): boolean => {
    const value: unknown = span[field];
    if (
      value === undefined ||
      value === "start" ||
      value === "center" ||
      value === "end"
    )
      return true;
    report({
      kind: "parameter",
      axis: `${path}.${field}`,
      value,
      reason: `"${String(value)}" is no alignment`,
      fix: 'state "start", "center" or "end"',
      feasible: { kind: "alternatives", values: ["start", "center", "end"] },
    });
    return false;
  };
  const aligned: boolean = alignment("align");
  const owned: boolean = alignment("own");
  const offset: boolean =
    span.offset === undefined ||
    admitEnvironmentNumber(
      `${path}.offset`,
      span.offset,
      { minimum: null, maximum: null, unit: "m" },
      report,
    );
  if (span.apart === undefined) return offset && aligned && owned;
  const apart: boolean = admitEnvironmentNumber(
    `${path}.apart`,
    span.apart,
    { minimum: 0, maximum: null, unit: "m" },
    report,
  );
  if (!aligned || !owned) return false;
  const own: unknown = span.own ?? span.align ?? "center";
  if (own !== "center") return offset && apart;
  report({
    kind: "parameter",
    axis: `${path}.own`,
    value: own,
    reason: "a span with `apart` lies beside its point, so its own point is an end",
    fix: "state `own` as `start` or `end`",
    feasible: { kind: "alternatives", values: ["start", "end"] },
  });
  return false;
}
