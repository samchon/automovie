import { AutoMovieGeometryTransform as Transform } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieModelSiteRequest,
  IAutoMovieCompilerModel as Model,
  IAutoMovieResult as Result,
} from "@automovie/interface";

import { withoutValue } from "../query-answer/withoutValue";
import type { IDriveModel } from "./IDriveModel";

export function prepareDriveModel(
  model: Model,
  source: Model.ISource,
): Result<IDriveModel, Finding, null> {
  const sites = model.product(source, { type: "affordances" });
  if (!sites.success) return withoutValue(sites);
  const prepared = model.prepare(source, {
    tables: ["site", "state"],
    sites: sites.value.map(({ id }) => id),
  });
  if (!prepared.success) return withoutValue(prepared);
  const lines = model.product(source, { type: "lines" });
  if (!lines.success) return withoutValue(lines);
  const solids = lines.value.length
    ? null
    : model.product(source, { type: "solids" });
  if (solids && !solids.success) return withoutValue(solids);
  const reader = prepared.value;
  const flexible: Set<string> = new Set();
  for (const line of lines.value) for (const end of [line.from, line.to])
    if (end.overhang !== undefined) flexible.add(end.affordance);
  return {
    success: true,
    value: {
      joints: reader.joints,
      affordances: sites.value,
      solids: solids?.value ?? null,
      validate(state) {
        const result = reader.read({ type: "state", state });
        return result.success ? [] : result.errors;
      },
      frames(ids, state, root) {
        if (ids.some((id) => flexible.has(id))) return undefined;
        const placement = Transform.of(root.position, root.rotation);
        const sites: IAutoMovieModelSiteRequest[] = ids.map((id) => ({
          type: "site",
          id,
          state,
          placement,
        }));
        const [resolved, ...posed] = reader.batch(
          [{ type: "state", state }, ...sites] as const,
        );
        if (!resolved.success) return undefined;
        const frames: Frame[] = [];
        for (const result of posed) {
          if (!result.success) return undefined;
          const { translation, rotation } = result.value.frame;
          frames.push({ position: translation, rotation });
        }
        return { frames, state: resolved.value.state };
      },
      site(id, state, root) {
        const result = reader.read({
          type: "site",
          id,
          state,
          placement: Transform.of(root.position, root.rotation),
        });
        if (!result.success) return undefined;
        const { translation, rotation } = result.value.frame;
        return { position: translation, rotation };
      },
    },
  };
}
