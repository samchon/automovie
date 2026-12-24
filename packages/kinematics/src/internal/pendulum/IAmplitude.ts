/** Jacobi's amplitude for one modulus, as the descending ratios of its arithmetic-geometric mean. */
export interface IAmplitude {
  /** The last phase per unit of the argument. */
  readonly scale: number;

  /** The half difference over the mean at each step, from the first. */
  readonly ratios: readonly number[];
}
