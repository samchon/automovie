import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

/**
 * Convert an absolute geometry model finding into a relative compiler finding while
 * preserving scalar/vector values, locations, causes, feasibility and witness metadata.
 */
export function toRelativePartFinding<Kind extends string>(
  finding: IAutoMovieCompilerFinding<Kind> & Pick<IAutoMovieCompilerRegistry.IRelative<Kind>, "via">,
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
    ...(finding.via === undefined ? {} : { via: authoredHops(finding.via) }),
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

type Hop = IAutoMovieCompilerRegistry.IHop;

// Geometry walks bound occurrences. In a declaration the shape belongs to the
// part, while a copy supplies an iteration and overrides, never its own shape.
function authoredHops(via: readonly Hop[]): readonly Hop[] {
  const first = via[0];
  if (!first || first.iteration !== undefined) return via;
  const path = first.segments;
  if (path[0] !== "root" || path.at(-2) !== "element" || path.at(-1) !== "shape") return via;
  const hops: Hop[] = [];
  let segments: (string | number)[] = ["root"];
  let i = 1;
  while (path[i] === "uses") {
    const name = path[i + 1];
    if (typeof name !== "string") return via;
    segments.push("part", "uses", name);
    i += 2;
    if (path[i] === "copies") {
      const iteration = path[i + 1];
      if (typeof iteration !== "number") return via;
      hops.push({ segments, iteration });
      segments = [];
      i += 2;
    } else if (path[i] === "course") ++i;
  }
  if (i !== path.length - 2) return via;
  segments.push("part", "element", "shape");
  hops.push({ segments }, ...via.slice(1));
  return hops;
}
