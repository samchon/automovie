import {
  AutoMovieGeometryRandom,
  type IAutoMovieGeometryPartCompiled,
  type IAutoMovieGeometryPartSpaceCompiled,
} from "@automovie/geometry";
import type { IAutoMovieCompilerOwner, IAutoMovieCompilerQueryContext } from "@automovie/interface";

import type { IPartModelQueries } from "./IPartModelQueries";
import type { collectSpaceControlLimits } from "./collectSpaceControlLimits";

interface ILayout extends IAutoMovieGeometryPartSpaceCompiled.ILayout {
  readonly scope?: readonly IAutoMovieCompilerOwner[];
}

/** Resolve only the selected layout objects named by concurrency limits. */
export function readLayoutControlModels(
  context: IAutoMovieCompilerQueryContext,
  queries: IPartModelQueries,
  limits: readonly collectSpaceControlLimits.IScopedLimit[],
  layouts: readonly ILayout[],
): ReadonlyMap<string, IAutoMovieGeometryPartCompiled> {
  const models = new Map<string, IAutoMovieGeometryPartCompiled>();
  const wanted = new Set(limits.flatMap(({ limit }) =>
    limit.members.map(({ thing }) => JSON.stringify(thing)),
  ));
  for (const { path, layout, scope } of layouts) {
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
      // Match the environment's selected declaration and occurrence draw. A local
      // shadow can expose different controls from a model of the same name at root.
      const { part } = use;
      let owners: readonly IAutoMovieCompilerOwner[] = [
        ...scope ?? [],
        { type: "environment", id: layout.id },
        { type: entry.type, id: entry.id },
      ];
      if (part.type === "reference") {
        owners = part.scope ?? owners;
        let member = context.member("part-model", part.id, owners);
        while (!member && part.scope === undefined && owners.length > 0) {
          owners = owners.slice(0, -1);
          member = context.member("part-model", part.id, owners);
        }
        if (!member) continue;
      }
      const model = queries.partUse(context, {
        id: entry.id, use, scope: owners,
        ...(layout.seed !== undefined && {
          seed: AutoMovieGeometryRandom.deriveNumericSeed(layout.seed, layout.id, entry.id, entry.id),
        }),
      }).value;
      if (model) models.set(key, model);
    }
  }
  return models;
}
