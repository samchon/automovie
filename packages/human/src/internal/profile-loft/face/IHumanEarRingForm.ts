/** A closed line round the ear at twelve places with optional named swellings. */
export interface IHumanEarRingForm {
  readonly places: readonly number[];
  readonly swellings?: Readonly<
    Record<string, { readonly at: number; readonly height: number; readonly wide: number }>
  >;
}
