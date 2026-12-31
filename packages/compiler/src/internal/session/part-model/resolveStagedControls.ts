import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerQueryContext,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IPartModelQueries } from "./IPartModelQueries";
import { nameStagedControls } from "./nameStagedControls";
import { stagedControlModels } from "./stagedControlModels";
import { toRelativePartFinding } from "./toRelativePartFinding";

/** Resolve public names once, before motion, loads and reports share the same play. */
export function resolveStagedControls(
  context: IAutoMovieCompilerQueryContext,
  staging: IAutoMovieStaging,
  open: () => IPartModelQueries,
): IAutoMovieStagingResult<IAutoMovieStaging, IAutoMovieStaging | null> {
  const models = stagedControlModels(context, staging, open);
  if (!models) return { success: true, value: staging };
  const errors: IAutoMovieCompilerFinding<"unsupported" | "reference" | "conflict">[] = [];
  let bodies: IAutoMovieStaging["bodies"][number][] | undefined;
  for (const [i, body] of staging.bodies.entries()) {
    const start = nameStagedControls(body.start, models, errors, ["bodies", i, "start"], body.id, true);
    if (start !== body.start) (bodies ??= [...staging.bodies])[i] = { ...body, start };
  }
  const statements = nameStagedControls(staging.statements, models, errors, ["statements"], undefined, true);
  const resolved: IAutoMovieStaging =
    !bodies && statements === staging.statements
      ? staging
      : { ...staging, bodies: bodies ?? staging.bodies, statements };
  return errors.length
    ? { success: false, value: resolved, errors: errors.map(toRelativePartFinding) }
    : { success: true, value: resolved };
}
