import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerLocation,
} from "@automovie/interface";

import { renderPath } from "./renderPath";

export function finding<Kind extends string>(
  kind: Kind,
  segments: readonly (string | number)[],
  sources: readonly IAutoMovieCompilerLocation[],
  value: unknown,
  expected: string,
  reason: string,
  fix: string,
): IAutoMovieCompilerFinding<Kind> {
  return {
    domain: "compiler",
    producer: "compiler",
    kind,
    severity: "error",
    segments: [...segments],
    path: renderPath(segments),
    sources: structuredClone(sources),
    iterations: [],
    value,
    expected,
    reason,
    fix,
  };
}
