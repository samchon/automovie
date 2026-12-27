import type { IDeclareQuadrupedAnimalProps } from "./IDeclareQuadrupedAnimalProps";

/**
 * The body of each measured group from its own row of measures.
 *
 * @param measures One row for each group.
 * @param read How a row states a body.
 */
export function tableQuadrupedCohorts<Cohort extends string, Row>(
  measures: Readonly<Record<Cohort, Row>>,
  read: (row: Row, cohort: Cohort) => IDeclareQuadrupedAnimalProps.ICohort,
): Record<Cohort, IDeclareQuadrupedAnimalProps.ICohort> {
  return Object.fromEntries(
    (Object.entries(measures) as [Cohort, Row][]).map(([cohort, row]) => [
      cohort,
      read(row, cohort),
    ]),
  ) as Record<Cohort, IDeclareQuadrupedAnimalProps.ICohort>;
}
