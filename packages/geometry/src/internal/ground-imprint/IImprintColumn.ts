/** One lattice column of a pressed ground. */
export interface IImprintColumn {
  /** Lattice number along x. */
  x: number;

  /** Lattice number along z. */
  z: number;

  /** Height of the undisturbed ground, metres. */
  readonly ground: number;

  /** Height now, metres. */
  height: number;

  /**
   * Height from which its resistance counts, metres. A press leaves it, so the
   * same load does not sink again into its own print. Material that arrives or
   * slides away moves it.
   */
  free: number;

  /** Height above the undisturbed ground from each second on. */
  history: [time: number, displacement: number][];

  /** The four columns beside it, from the time at which they are first asked for. */
  beside?: readonly IImprintColumn[];
}
