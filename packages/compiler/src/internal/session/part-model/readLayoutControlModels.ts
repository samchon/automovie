import type {
  IAutoMovieGeometryPartCompiled,
  IAutoMovieGeometryPartSpaceCompiled,
} from "@automovie/geometry";
import type { IAutoMovieCompilerQueryContext } from "@automovie/interface";

import type { IPartModelQueries } from "./IPartModelQueries";
import type { collectSpaceControlLimits } from "./collectSpaceControlLimits";

/** Resolve only the selected layout objects named by concurrency limits. */
export function readLayoutControlModels(
  context: IAutoMovieCompilerQueryContext,
  queries: IPartModelQueries,
  limits: readonly collectSpaceControlLimits.IScopedLimit[],
  layouts: readonly IAutoMovieGeometryPartSpaceCompiled.ILayout[],
): ReadonlyMap<string, IAutoMovieGeometryPartCompiled> {
  const models = new Map<string, IAutoMovieGeometryPartCompiled>();
  const wanted = new Set(limits.flatMap(({ limit }) =>
    limit.members.map(({ thing }) => JSON.stringify(thing)),
  ));
  for (const { path, layout } of layouts) {
    for (const entry of layout.entries) {
      if (entry.type !== "place" || entry.content.type !== "object") continue;
      const use = entry.content.model;
      if (!("part" in use)) continue;
      const key = JSON.stringify([...path, entry.id]);
      if (!wanted.has(key)) continue;
      const { when } = entry;
      if (when && !("axis" in when ? [when] : when).every(({ axis, option }) => {
        const chosen = layout.choices;
        return chosen && Object.hasOwn(chosen, axis) &&
          (typeof option === "string" ? option === chosen[axis] : option.includes(chosen[axis]!));
      })) continue;
      const model = queries.partUse(context, { id: entry.id, use }).value;
      if (model) models.set(key, model);
    }
  }
  return models;
}
