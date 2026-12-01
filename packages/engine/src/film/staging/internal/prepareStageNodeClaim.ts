import type { IAutoMovieViolationCollector } from "@automovie/interface";

import { describeInvalidValue } from "../../../validation/internal/describeInvalidValue";

/*
 * Track occupied node ids across the categories of one staging call.
 */
export function prepareStageNodeClaim(
  out: IAutoMovieViolationCollector,
): (id: string, path: string) => void {
  const ids: string[] = [];
  return (id: string, path: string): void => {
    if (ids.includes(id))
      out.push(
        "type",
        path,
        `id "${describeInvalidValue(id)}" must be unique in the scene`,
        id,
      );
    ids.push(id);
  };
}
