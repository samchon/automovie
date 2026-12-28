import type { IAutoMovieGeometryPartCompiled } from "@automovie/geometry";
import type { IAutoMovieCompilerQueryContext, IAutoMovieStaging } from "@automovie/interface";

import { scopedDeclarationKey } from "../../records/scopedDeclarationKey";
import type { IPartModelQueries } from "./IPartModelQueries";

/** One control table per referenced model in this pass. Rig reading places model failures at the body. */
export function stagedControlModels(
  context: IAutoMovieCompilerQueryContext,
  staging: IAutoMovieStaging,
  open: () => IPartModelQueries,
  selected?: ReadonlySet<string>,
): ReadonlyMap<string, IAutoMovieGeometryPartCompiled> {
  const models = new Map<string, IAutoMovieGeometryPartCompiled>();
  const known = new Map<string, IAutoMovieGeometryPartCompiled | null>();
  for (const { id, rig } of staging.bodies) {
    if (selected && !selected.has(id)) continue;
    if (rig.type !== "reference" || rig.target !== "part-model") continue;
    const { scope } = rig;
    const key = scopedDeclarationKey(rig.id, scope ?? []);
    let model = known.get(key);
    if (model === undefined) {
      const compiled = open().compile(context, {
        id: rig.id,
        ...(scope === undefined ? {} : { scope }),
      }, "omit");
      model = compiled.success ? compiled.value : null;
      known.set(key, model);
    }
    if (model) models.set(id, model);
  }
  return models;
}
