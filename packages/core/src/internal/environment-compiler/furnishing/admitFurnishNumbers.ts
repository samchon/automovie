import type { IAutoMovieEnvironmentRelation } from "@automovie/interface";

import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import { admitEnvironmentNumber } from "../admitEnvironmentNumber";
import { admitEnvironmentSpan } from "../admitEnvironmentSpan";

/**
 * Check the spans and numbers of a relation.
 *
 * @param relation The relation.
 * @param path Where the content states it, such as `pieces.sofa.relation`.
 * @param report Takes the findings.
 */
export function admitFurnishNumbers(
  relation: IAutoMovieEnvironmentRelation,
  path: string,
  report: (finding: IEnvironmentFinding) => void,
): void {
  const numbers: Record<string, number | undefined> = {};
  if ("elevation" in relation) numbers.elevation = relation.elevation;
  if (relation.type === "wall") numbers.gap = relation.gap;
  if ("along" in relation)
    admitEnvironmentSpan(`${path}.along`, relation.along, report);
  for (const [name, value] of Object.entries(numbers))
    if (value !== undefined)
      admitEnvironmentNumber(
        `${path}.${name}`,
        value,
        { minimum: 0, maximum: null, unit: "m" },
        report,
      );
}
