/** Values of one coordinate or root that a base states at one second. */
export interface IBaseKey {
  readonly second: number;
  readonly value: readonly number[];

  /** Per second, or `null` when it follows from the neighbouring keys. */
  readonly rate: readonly number[] | null;
}
