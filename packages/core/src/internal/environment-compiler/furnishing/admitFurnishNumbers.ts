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
  const numbers: Record<string, readonly [number | undefined, number | null]> =
    {};
  if ("elevation" in relation) numbers.elevation = [relation.elevation, 0];
  if ("gap" in relation)
    numbers.gap = [relation.gap, relation.type === "wall" ? 0 : null];
  if ("heading" in relation) numbers.heading = [relation.heading, null];
  if ("along" in relation)
    admitEnvironmentSpan(`${path}.along`, relation.along, report);
  if ("at" in relation && relation.at !== undefined) {
    numbers["at.x"] = [relation.at.x, null];
    numbers["at.z"] = [relation.at.z, null];
  }
  for (const [name, [value, minimum]] of Object.entries(numbers))
    if (value !== undefined)
      admitEnvironmentNumber(
        `${path}.${name}`,
        value,
        { minimum, maximum: null, unit: name === "heading" ? "deg" : "m" },
        report,
      );
}
