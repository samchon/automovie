import type {
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieStagedMotion,
  IAutoMovieStaging,
} from "@automovie/interface";

import type { IPartModelQueries } from "./IPartModelQueries";
import { collectSpaceControlLimits } from "./collectSpaceControlLimits";
import { evaluateSpaceControlLimits } from "./evaluateSpaceControlLimits";
import { prepareReplacementPaths } from "./prepareReplacementPaths";
import { readLayoutControlModels } from "./readLayoutControlModels";
import { stagedControlModels } from "./stagedControlModels";
import { toRelativePartFinding } from "./toRelativePartFinding";

type Issue = IAutoMovieCompilerRegistry.IRelative<"reference" | "conflict">;

/** Check selected static and animated controls once on the played interval. */
export function checkStagedEnvironmentLimits(
  context: IAutoMovieCompilerQueryContext,
  staging: IAutoMovieStaging,
  motion: IAutoMovieStagedMotion,
  open: () => IPartModelQueries,
  read: (id: string, scope?: readonly IAutoMovieCompilerOwner[]) => IAutoMovieEnvironmentDeclaration | undefined,
  replacements?: readonly IAutoMovieStagedMotion.IReplacement[],
): readonly Issue[] {
  const issues: Issue[] = [];
  let controls: ReturnType<typeof stagedControlModels>;
  const grounds = replacements && new Map(replacements.map(({ body, ground }) => [body, ground]));
  for (const [i, { id: ground, rig }] of staging.bodies.entries()) {
    if (rig.type !== "reference" || rig.target !== "environment") continue;
    const member = context.member("environment", rig.id, rig.scope);
    if (!member?.field("controlLimits")?.value?.length && !member?.field("space")?.value) continue;
    const layout = read(rig.id, rig.scope);
    if (!layout) continue;
    const { space } = layout;
    const limits: collectSpaceControlLimits.IScopedLimit[] = (layout.controlLimits ?? []).map(
      (limit, index) => ({ limit, segments: ["controlLimits", index] }),
    );
    if (space) limits.push(...collectSpaceControlLimits(space));
    if (!limits.length) continue;
    const queries = open();
    const placed = space ? queries.space(context, { space, replaced: [] }).value : null;
    const layoutModels = readLayoutControlModels(context, queries, limits, [
      { path: [], layout, scope: rig.scope }, ...(placed?.layouts ?? []),
    ]);
    const available = new Set(layoutModels.keys());
    for (const { path } of placed?.occurrences ?? []) available.add(JSON.stringify(path));
    for (const { path } of placed?.openings ?? []) available.add(JSON.stringify(path));
    const standsFor = new Map<string, string>();
    const pathOf = prepareReplacementPaths(space);
    for (const { id, replaces } of staging.bodies) {
      if (!replaces || (grounds && grounds.get(id) !== ground)) continue;
      const key = JSON.stringify(pathOf(replaces));
      if (available.has(key)) standsFor.set(key, id);
    }
    controls ??= stagedControlModels(context, staging, open) ?? new Map();
    for (const error of evaluateSpaceControlLimits({
      limits, seconds: motion.interval.end, motion, placed, standsFor, layoutModels,
      compiledByBody: controls,
    })) {
      issues.push({ ...toRelativePartFinding(error), via: [{ segments: ["bodies", i, "rig"] }] });
    }
  }
  return issues;
}
