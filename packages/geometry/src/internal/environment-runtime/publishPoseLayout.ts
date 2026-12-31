import type {
  AutoMovieEnvironmentFindingKind,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRegistry,
  IAutoMovieResult,
} from "@automovie/interface";

import { comparePlainKeys } from "../plain-content/comparePlainKeys";

type Finding = IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind>;

/** Publish a pose's layout findings at the same unbound root as an immediate pose request. */
export function publishPoseLayout<T>(
  result: IAutoMovieResult<T, IAutoMovieCompilerRegistry.IRelative<AutoMovieEnvironmentFindingKind>, T | null>,
): IAutoMovieResult<T, Finding, T | null> {
  if (result.success && !result.warnings?.length) return result;
  const warnings = result.warnings?.length ? { warnings: publish(result.warnings) } : {};
  return result.success
    ? { success: true, value: result.value, ...warnings }
    : { success: false, value: result.value, errors: publish(result.errors), ...warnings };

  function publish<K extends string>(
    rows: readonly IAutoMovieCompilerFinding<K>[],
  ): IAutoMovieCompilerFinding<K>[] {
    return rows.map((row) => {
      let path = "$";
      for (const segment of row.segments)
        path += typeof segment === "string" && /^[a-zA-Z_$][a-zA-Z_$0-9]*$/.test(segment)
          ? "." + segment : "[" + JSON.stringify(segment) + "]";
      return { ...structuredClone(row), path, ...(row.causes && { causes: publish(row.causes) }) };
    }).sort((a, b) => comparePlainKeys(a.segments, b.segments) ||
      comparePlainKeys(a.kind, b.kind) || comparePlainKeys(a.expected, b.expected));
  }
}
