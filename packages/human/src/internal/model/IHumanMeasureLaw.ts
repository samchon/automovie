/** A relation that several measures of one person have to satisfy together. */
export interface IHumanMeasureLaw<Measures> {
  /** Fields of the person that may give way, or groups of them, from the root of the parameters. */
  readonly fields: readonly (readonly string[])[];

  /** Name what keeps the measures from standing together, or `null` where they do. */
  readonly judge: (measures: Measures) => string | null;
}
