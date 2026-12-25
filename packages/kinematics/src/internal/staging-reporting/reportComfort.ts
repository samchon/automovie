import type { IAutoMovieStagingReportComfort } from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { findComforts } from "../motion-measuring/findComforts";
import { readComfort } from "./readComfort";

/**
 * Tell how easy the poses of each body were for it, played and before the corrections.
 *
 * A body whose rig states no comfort has no entry. The numbers compare two motions of one body
 * and judge neither.
 */
export function reportComfort(
  context: IMeasureContext,
): readonly IAutoMovieStagingReportComfort[] {
  const { laid, staging } = context;
  return staging.bodies.flatMap((body, number) => {
    const uses = findComforts(body, null);
    if (typeof uses === "string") return [];
    const played: IAutoMovieStagingReportComfort.IValue | null = readComfort(
      context,
      number,
      uses,
    );
    if (played === null) return [];
    return [
      {
        body: body.id,
        played,
        laid: laid && readComfort({ ...context, motion: laid }, number, uses),
      },
    ];
  });
}
