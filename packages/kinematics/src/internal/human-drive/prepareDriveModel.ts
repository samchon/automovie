import { AutoMovieGeometryTransform as Transform } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieCompilerModel as Model,
  IAutoMovieResult as Result,
} from "@automovie/interface";

import type { IDriveModel } from "./IDriveModel";

export function prepareDriveModel(model: Model, source: Model.ISource): Result<IDriveModel, Finding, null> {
  const sites = model.product(source, { type: "affordances" });
  if (!sites.success) return sites;
  const prepared = model.prepare(source, {
    tables: ["site", "state"], sites: sites.value.map(({ id }) => id),
  });
  if (!prepared.success) return prepared;
  const lines = model.product(source, { type: "lines" });
  if (!lines.success) return lines;
  const solids = lines.value.length ? null : model.product(source, { type: "solids" });
  if (solids && !solids.success) return solids;
  const reader = prepared.value;
  return { success: true, value: {
    joints: reader.joints, affordances: sites.value, solids: solids?.value ?? null,
    validate(state) {
      const result = reader.read({ type: "state", state });
      return result.success ? [] : result.errors;
    },
    site(id, state, root) {
      const result = reader.read({ type: "site", id, state, placement: Transform.of(root.position, root.rotation) });
      if (!result.success) return undefined;
      const { translation, rotation } = result.value.frame;
      return { position: translation, rotation };
    },
  } };
}
