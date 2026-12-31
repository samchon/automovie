import type { IAutoMovieModelProducts, IAutoMoviePartLaws } from "@automovie/interface";

import type { AutoMovieGeometryPartLaws } from "../../model/AutoMovieGeometryPartLaws";
import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { setOwnProperty } from "../part-model/setOwnProperty";
import { prepareLawPaths } from "./prepareLawPaths";

type Key = "frictions" | "stems";
type Feature = IAutoMovieModelProducts.IFeature;

/** Bind one declared row for all copies of its target. */
export function projectPartRows<K extends Key, T>(
  compiled: IAutoMovieGeometryPartCompiled,
  key: K,
  issues: ModelIssues,
  bind: (
    entries: NonNullable<IAutoMoviePartLaws[K]>,
    name: string,
    scope: AutoMovieGeometryPartLaws.IScope,
    path: readonly (string | number)[],
  ) => T | undefined,
  base?: Readonly<Record<string, T>>,
): Readonly<Record<string, T>> {
  let select: ReturnType<typeof prepareLawPaths<Feature>> | undefined;
  let result: Record<string, T> | undefined;
  for (const scope of compiled.partLaws ?? []) {
    const entries = scope.laws[key];
    if (!entries) continue;
    for (const name of Object.keys(entries)) {
      const path = [...scope.source, key, name];
      select ??= prepareLawPaths(compiled.features, (row) => row.source.path);
      const parts = select(scope.path, name);
      if (!parts.length) {
        issues.tell("model.assembly", "reference", path, "This path selects no assembled part.", name);
        continue;
      }
      const value = bind(entries, name, scope, path);
      if (value === undefined) continue;
      result ??= { ...base };
      for (const { partId } of parts) setOwnProperty(result, partId, value);
    }
  }
  return result ?? base ?? {};
}
