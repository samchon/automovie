import type { IAutoMovieCompilerRegistry } from "@automovie/interface";

export function familyFinding<Kind extends string>(
  producer: string,
  kind: Kind,
  segments: readonly (string | number)[],
  value: IAutoMovieCompilerRegistry.IRelative<Kind>["value"],
  reason: string,
  fix: string,
  expected: string = fix,
): IAutoMovieCompilerRegistry.IRelative<Kind> {
  return {
    domain: "compiler",
    severity: "error",
    producer,
    kind,
    segments,
    value,
    path: "",
    sources: [],
    iterations: [],
    reason,
    expected,
    fix,
  };
}
