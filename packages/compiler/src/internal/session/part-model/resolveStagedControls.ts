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
): IAutoMovieStagingResult<IAutoMovieStaging> {
  const models = stagedControlModels(context, staging, open);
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
