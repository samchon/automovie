import type { IAutoMovieModelOutputStream } from "@automovie/interface";

import type { ModelIssues } from "./ModelIssues";

/** A stream may start at rest. Its end must be below the outlet. */
export function checkStream(
  { speed, falls }: IAutoMovieModelOutputStream,
  path: readonly (string | number)[],
  issues: ModelIssues,
): boolean {
  const validSpeed: boolean = speed >= 0 && speed < Infinity;
  const validDrop: boolean = falls > 0 && falls < Infinity;
  if (!validSpeed)
    issues.tell("model.bind", "range", [...path, "to", "speed"],
      "Stream speed must be finite and nonnegative.", speed);
  if (!validDrop)
    issues.tell("model.bind", "range", [...path, "to", "falls"],
      "The drop of a stream must be positive and finite.", falls);
  return validSpeed && validDrop;
}
