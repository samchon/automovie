import type { IDeclareQuadrupedAnimalProps } from "./IDeclareQuadrupedAnimalProps";

/**
 * What tells one kind of four-legged animal from another: what its joints allow
 * and the bodies measured of it.
 */
export interface IQuadrupedSpecies<Cohort extends string> extends Pick<
  IDeclareQuadrupedAnimalProps<never>, "family" | "name" | "joints" | "units"
> {
  /** The body of each measured group. */
  cohorts: Readonly<Record<Cohort, Readonly<IDeclareQuadrupedAnimalProps.ICohort>>>;
}
