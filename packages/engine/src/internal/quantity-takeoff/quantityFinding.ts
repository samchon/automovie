import type {
  AutoMovieQuantityBasis,
  AutoMovieQuantitySubject,
  IAutoMovieQuantityContributor,
  IAutoMovieQuantityFinding,
} from "@automovie/interface";

import { roundDrawingScalar } from "../drawing-rounding/roundDrawingScalar";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { QUANTITY_CELL_UNION_APPROXIMATION } from "./QUANTITY_CELL_UNION_APPROXIMATION";
import { QUANTITY_UNITS } from "./QUANTITY_UNITS";
import { sumContributors } from "./sumContributors";

/*
 * Turn one subject's owner tally into its bounded finding.
 *
 * Owners are ordered by rounded value descending, then by id. The total is
 * summed over every owner before the bound is applied, so naming fewer owners
 * never changes the number somebody orders against, and the omitted count and
 * value let a reader reconcile the two.
 *
 * The bound is already admitted and owner values are borrowed; totals sum
 * individually rounded owner values, not raw measurements. Sorting and both
 * slices use O(O log O) time/O(O) temporary space for O owners; the returned
 * prefix belongs to the report and nothing is cached. The space-volume subject
 * is always labelled approximate, including shell-only inputs.
 */
export function quantityFinding(
  subject: AutoMovieQuantitySubject,
  owners: ReadonlyMap<string, number>,
  bound: number,
): IAutoMovieQuantityFinding {
  const ordered: IAutoMovieQuantityContributor[] = [...owners.entries()]
    .map(
      ([owner, value]: [string, number]): IAutoMovieQuantityContributor => ({
        owner,
        value: roundDrawingScalar(value),
      }),
    )
    .sort(
      (
        left: IAutoMovieQuantityContributor,
        right: IAutoMovieQuantityContributor,
      ): number =>
        right.value - left.value || compareCodeUnits(left.owner, right.owner),
    );
  const omitted: IAutoMovieQuantityContributor[] = ordered.slice(bound);
  const basis: AutoMovieQuantityBasis =
    subject === "space-volume" ? "approximate" : "exact";
  return {
    subject,
    unit: QUANTITY_UNITS[subject],
    total: roundDrawingScalar(sumContributors(ordered)),
    owners: ordered.length,
    basis,
    approximation:
      basis === "approximate"
        ? QUANTITY_CELL_UNION_APPROXIMATION
        : null,
    contributors: ordered.slice(0, bound),
    omittedOwners: omitted.length,
    omittedValue: roundDrawingScalar(sumContributors(omitted)),
  };
}
