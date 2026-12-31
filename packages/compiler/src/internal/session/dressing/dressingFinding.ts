import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
} from "@automovie/interface";

/** Keep authored locations out of shared Dressing data. */
export function dressingFinding(
  producer: string,
  kind: IAutoMovieModelReader.Finding,
  segments: readonly (string | number)[],
  expected: string,
  reason: string,
  value: number | string | null = null,
): IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding> {
  return {
    domain: "compiler",
    kind,
    producer,
    segments,
    expected,
    reason,
    value,
    severity: "error",
    path: "",
    sources: [],
    iterations: [],
    fix: `Supply ${expected}.`,
  };
}
