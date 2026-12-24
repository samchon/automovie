/** The greatest angle of a measured border at one azimuth. */
export interface IBorderRow {
  /** Greatest angle from the pole, degrees. */
  readonly most: number;

  /** Its change for one degree of azimuth: one side, or the lower and the upper one at a row. */
  readonly slopes: readonly number[];

  /** Azimuths of the rows around it, degrees, with the present one between them, or `null` with a single row. */
  readonly between: readonly [from: number, to: number] | null;
}
