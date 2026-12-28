/** Values of one coordinate or root that a base states at one second. */
export interface IBaseKey {
  readonly second: number;
  readonly value: readonly number[];

  /** Per second, or `null` when it follows from the neighbouring keys. */
  readonly rate: readonly number[] | null;

  /** Unshared end of the incoming interpolation at a step. */
  readonly incoming?: { readonly value: readonly number[]; readonly rate: readonly number[] };
}
