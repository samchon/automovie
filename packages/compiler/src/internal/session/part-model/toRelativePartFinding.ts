import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

/**
 * Convert an absolute geometry model finding into a relative compiler finding while
 * preserving scalar/vector values, locations, causes, feasibility and witness metadata.
 */
export function toRelativePartFinding<Kind extends string>(
  finding: IAutoMovieCompilerFinding<Kind>,
): IAutoMovieCompilerRegistry.IRelative<Kind> {
  const { value } = finding;
  const isNumberList: boolean =
    Array.isArray(value) && value.every((item) => typeof item === "number");
  return {
    domain: "compiler",
    producer: finding.producer,
    kind: finding.kind,
    severity: finding.severity,
    segments: finding.segments,
    path: "",
    sources: [],
    iterations: [],
    value:
      value === null ||
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean"
        ? value
        : isNumberList
          ? (value as readonly number[])
          : null,
    expected: finding.expected,
    reason: finding.reason,
    fix: finding.fix,
    ...(finding.causes === undefined
      ? {}
      : { causes: finding.causes.map(toRelativePartFinding) }),
    ...(finding.feasible === undefined ? {} : { feasible: finding.feasible }),
    ...(finding.termination === undefined
      ? {}
      : { termination: finding.termination }),
    ...(finding.witness === undefined ? {} : { witness: finding.witness }),
    ...(finding.verdict === undefined ? {} : { verdict: finding.verdict }),
  };
}
