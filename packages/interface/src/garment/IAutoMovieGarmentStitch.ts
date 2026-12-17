/** Corresponding draw vertices in sewing order, including both endpoints. */
export interface IAutoMovieGarmentStitch {
  readonly id: string;
  readonly a: readonly number[];
  readonly b: readonly number[];
  /** Notch identifiers at the paired stations, null elsewhere. */
  readonly notches: readonly (string | null)[];
}
