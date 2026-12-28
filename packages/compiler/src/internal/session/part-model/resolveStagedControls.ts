import type { IAutoMovieGeometryPartCompiled } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerQueryContext,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IPartModelQueries } from "./IPartModelQueries";
import { nameStagedControls } from "./nameStagedControls";
import { toRelativePartFinding } from "./toRelativePartFinding";

/** Resolve public names once, before motion, loads and reports share the same play. */
export function resolveStagedControls(
  context: IAutoMovieCompilerQueryContext,
  staging: IAutoMovieStaging,
  open: () => IPartModelQueries,
): IAutoMovieStagingResult<IAutoMovieStaging> {
  const models = new Map<string, IAutoMovieGeometryPartCompiled>();
  for (const { id, rig } of staging.bodies) {
    if (rig.type !== "reference" || rig.target !== "part-model") continue;
    const { scope } = rig;
    const compiled = open().compile(context, {
      id: rig.id,
      ...(scope === undefined ? {} : { scope }),
    });
    // Rig reading reports model failures with the body's own location.
    if (compiled.success) models.set(id, compiled.value);
  }
  if (!models.size) return { success: true, value: staging };
  const errors: IAutoMovieCompilerFinding<"unsupported" | "reference">[] = [];
  const bodies = staging.bodies.map((body, i) => {
    const start = nameStagedControls(body.start, models, errors, ["bodies", i, "start"], body.id);
    return start === body.start ? body : { ...body, start };
  });
  const statements = nameStagedControls(staging.statements, models, errors, ["statements"]);
  return errors.length
    ? { success: false, value: null, errors: errors.map(toRelativePartFinding) }
    : { success: true, value: { ...staging, bodies, statements } };
}
