import type { INumberBounds } from "./INumberBounds";
import type { IReadingReport } from "./IReadingReport";
import type { ReadingPath } from "./ReadingPath";
import { addFinding } from "./addFinding";

/** Test one stated number against its bounds. An absent one passes. */
export function checkNumber(
  report: IReadingReport,
  segments: ReadingPath,
  value: number | undefined,
  { least = -Infinity, above = -Infinity, most = Infinity, below = Infinity, whole = false, unit = "" }: INumberBounds,
): boolean {
  if (value === undefined) return true;
  const inside: boolean = value >= least && (above === -Infinity ||
    value > above) &&
    value <= most && (below === Infinity ||
      value < below) && (whole === false ||
      Number.isInteger(value));
  if (inside) return true;
  const minimum: number = Math.max(least, above);
  const maximum: number = Math.min(most, below);
  const lower: string = minimum === -Infinity
    ? ""
    : `${above > least ? "above" : "at least"} ${minimum}`;
  const upper: string = maximum === Infinity
    ? ""
    : `${below < most ? "below" : "at most"} ${maximum}`;
  const field: string = `${segments[segments.length - 1]}`;
  addFinding(report, {
    kind: "range",
    segments,
    value,
    expected: `A ${whole ? "whole " : ""}number ${[lower, upper].filter((text: string): boolean => text !== "").join(" and ")}`.trim(),
    reason: `${field} is ${value}${unit === "" ? "" : ` ${unit}`}.`,
    fix: `State ${field} within its bounds.`,
    feasible: {
      kind: "range",
      minimum: minimum === -Infinity ? null : minimum,
      maximum: maximum === Infinity ? null : maximum,
      unit,
      ...(whole ? { whole } : {}),
      ...(above > least ? { open: below < most ? "both" as const : "minimum" as const } : below < most ? { open: "maximum" as const } : {}),
    },
  });
  return false;
}
