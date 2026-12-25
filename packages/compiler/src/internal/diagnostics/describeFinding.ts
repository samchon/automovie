import type {
  IAutoMovieCompilerFinding,
  IAutoMovieError,
  IAutoMovieErrorFeasible,
} from "@automovie/interface";

import { renderPath } from "./renderPath";

/**
 * Write a finding as text: what is wrong and where, what was expected, how to correct it,
 * which values are accepted, and what caused it.
 *
 * A value is written when it is one number, one text or one truth value. A larger one is
 * read at its place.
 */
export function describeFinding(finding: IAutoMovieError): string {
  const lines: string[] = [
    `${finding.severity} ${placeOf(finding)}: ${finding.reason}`,
    `  expected ${finding.expected}${receivedOf(finding.value)}`,
    `  ${finding.fix}`,
  ];
  if ("feasible" in finding && finding.feasible)
    lines.push(`  accepts ${describeFeasible(finding.feasible)}`);
  if ("causes" in finding && finding.causes)
    for (const cause of finding.causes)
      lines.push(
        `  caused by ${describeFinding(cause).replaceAll("\n", "\n  ")}`,
      );
  return lines.join("\n");
}

/** The place in the source, then the path in the declaration (or segments such as byte offsets) and the address in the film. */
function placeOf(finding: IAutoMovieError): string {
  const { path, location } = finding;
  const {
    sources = [],
    iterations = [],
    segments = [],
  }: Partial<Pick<IAutoMovieCompilerFinding, "sources" | "iterations" | "segments">> =
    "sources" in finding ? finding : {};
  const where: string = path !== ""
    ? path
    : segments.length > 0
      ? renderPath(segments)
      : "";
  return [
    sources
      .map(({ file, line, column }) => `${file}:${line}:${column}`)
      .join(" < "),
    where,
    iterations.length === 0 ? "" : `in pass ${iterations.join(".")}`,
    location?.subject === undefined || location.subject === where
      ? ""
      : `for ${location.subject}`,
    location?.filmTime === undefined ? "" : `at ${location.filmTime} s`,
  ].filter((part) => part !== "").join(" ");
}

function receivedOf(value: unknown): string {
  if (typeof value === "string") return `, received ${JSON.stringify(value)}`;
  return typeof value === "number" || typeof value === "boolean"
    ? `, received ${value}`
    : "";
}

/** Every kind of accepted value. A kind that is added later fails the type check. */
function describeFeasible(feasible: IAutoMovieErrorFeasible): string {
  switch (feasible.kind) {
    case "range": {
      const { minimum, maximum, open, unit, whole } = feasible;
      const from: string = minimum === null
        ? "any"
        : `${open === "minimum" || open === "both" ? "above " : ""}${minimum}`;
      const to: string = maximum === null
        ? "any"
        : `${open === "maximum" || open === "both" ? "below " : ""}${maximum}`;
      return `${from} to ${to}${unit === "" ? "" : ` ${unit}`}${whole ? ", whole numbers only" : ""}`;
    }
    case "alternatives":
      return feasible.values.length === 0
        ? "no other value"
        : feasible.values.join(", ");
    default:
      return feasible satisfies never;
  }
}
