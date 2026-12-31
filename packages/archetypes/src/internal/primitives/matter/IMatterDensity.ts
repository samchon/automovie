/** Density in kilograms per cubic metre, with the source of a measured value or a note for an estimate. */
export interface IMatterDensity {
  /** Kilograms per cubic metre. */
  readonly kgPerM3: number;
  /** Publication and measured quantity of a sourced value. Absent for an estimate. */
  readonly source?: string;
  /** How an estimate was derived. Absent for a sourced value. */
  readonly estimate?: string;
}
