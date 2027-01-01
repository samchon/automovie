import {
  AutoMovieGeometryRandom,
  type IAutoMovieGeometryPartCompiled,
  type IAutoMovieGeometryPartSpaceCompiled,
} from "@automovie/geometry";
import type { IAutoMovieCompilerOwner, IAutoMovieCompilerQueryContext, IAutoMoviePartUse } from "@automovie/interface";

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
      if (entry?.type !== "place" || entry.content?.type !== "object") continue;
      const use = entry.content.model;
      if (!use || typeof use !== "object" || !("part" in use) || !use.part) continue;
      const prefix = [...path, entry.id];
      if (use.copies === undefined ? !wanted.has(JSON.stringify(prefix))
        : !use.copies?.some((copy) => copy && wanted.has(JSON.stringify([...prefix, copy.key])))) continue;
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
      const read = (key: string, modelUse: IAutoMoviePartUse): void => {
        if (!wanted.has(key) || models.has(key)) return;
        const model = queries.partUse(context, {
          id: entry.id, use: modelUse, scope: owners,
          ...(layout.seed !== undefined && {
            seed: AutoMovieGeometryRandom.deriveNumericSeed(layout.seed, layout.id, entry.id, entry.id),
          }),
        }).value;
        if (model) models.set(key, model);
      };
      if (use.copies === undefined) read(JSON.stringify(prefix), use);
      else if (!use.course) {
        // Geometry's environmentCopies expands a singular use at [entry, key].
        // The ordinal locates the frame but never names the model.
        const { copies, ...common } = use;
        const seen = new Set<string>();
        for (const copy of copies) {
          if (!copy) continue;
          const { key, frame, seed, detail, values, choices } = copy;
          if (!key || seen.has(key)) continue;
          seen.add(key);
          const address = JSON.stringify([...prefix, key]);
          if (!frame || !wanted.has(address)) continue;
          read(address, {
            ...common,
            ...(seed !== undefined && { seed }),
            ...(detail !== undefined && { detail }),
            ...(values && { values: { ...common.values, ...values } }),
            ...(choices && { choices: { ...common.choices, ...choices } }),
          });
        }
      }
    }
  }
  return models;
}
