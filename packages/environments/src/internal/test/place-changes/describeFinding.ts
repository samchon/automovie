import type { IAutoMovieCompilerFinding } from "@automovie/interface";

/** What two compilations must tell alike: the kind, path and value, and those of each cause. */
export function describeFinding({
  kind,
  path,
  value,
  causes = [],
}: IAutoMovieCompilerFinding): readonly unknown[] {
  return [kind, path, value, ...causes.map(describeFinding)];
}
