import type { IAutoMovieCompilerFinding } from "@automovie/interface";

import type { IRigFinding } from "./IRigFinding";

/** The kinds that a finding of the staging has as well. */
const SHARED: ReadonlySet<string> = new Set<IRigFinding["kind"]>([
  "duplicate",
  "reference",
  "function",
  "unsupported",
  "cycle",
  "range",
  "missing",
  "conflict",
  "missed",
  "ambiguous",
  "budget",
  "damaged",
  "undecided",
  "uncalculated",
]);

/**
 * Restate a finding of another query at its place in the declaration that is read.
 *
 * The place in the file is left out, because one record answers every use of the
 * declaration. A kind that only the other query knows is named in the reason: a service
 * that is not there is `unsupported`, an answer without a proof `undecided`, and what does
 * not fit together a `conflict`.
 */
export function relativeFinding(
  finding: IAutoMovieCompilerFinding,
): IRigFinding {
  const { kind, value } = finding;
  const number: boolean = Array.isArray(value) &&
    value.every((entry) => typeof entry === "number");
  return {
    domain: "compiler",
    producer: finding.producer,
    kind: SHARED.has(kind)
      ? kind as IRigFinding["kind"]
      : kind === "service"
        ? "unsupported"
        : kind === "uncertain"
          ? "undecided"
          : "conflict",
    severity: finding.severity,
    segments: finding.segments,
    path: "",
    sources: [],
    iterations: [],
    value: value === null || typeof value === "string" || typeof value === "number" || typeof value === "boolean"
      ? value
      : number
        ? value as readonly number[]
        : null,
    expected: finding.expected,
    reason: SHARED.has(kind) ? finding.reason : `${kind}: ${finding.reason}`,
    fix: finding.fix,
    ...(finding.feasible === undefined ? {} : { feasible: finding.feasible }),
    ...(finding.causes === undefined
      ? {}
      : { causes: finding.causes.map(relativeFinding) }),
    ...(finding.termination === undefined
      ? {}
      : { termination: finding.termination }),
    ...(finding.witness === undefined ? {} : { witness: finding.witness }),
    ...(finding.verdict === undefined ? {} : { verdict: finding.verdict }),
  };
}
