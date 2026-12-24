import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IAskedRange } from "./IAskedRange";
import { tellMeasured } from "./tellMeasured";

/**
 * Make bounds that have crossed at this second one value.
 *
 * Bounds that change over time are compared by nobody before. No value lies between crossed
 * ones, so the least one counts, because it is stated first. Within the tolerance they are
 * taken for one value and nothing is told.
 */
export function orderBounds(
  asked: IAskedRange,
  tolerance: number,
  statement: number,
  findings: StagedFinding[],
): IAskedRange {
  const { least, most, leastRate } = asked;
  if (!(least > most)) return asked;
  if (least - most > tolerance)
    findings.push(tellMeasured(
      statement, "conflict", "A least value below the greatest one", `At this second at least ${least} and at most ${most} are asked, and no value is both. The least one is played.`,
      "Move the keys of one bound so that both leave room at every second.",
    ));
  return { ...asked, most: least, mostRate: leastRate };
}
