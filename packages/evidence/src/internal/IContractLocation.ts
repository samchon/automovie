/** Locate local documents and an optional shared reference root. */
export interface IContractLocation {
  /** Absolute production directory containing the local work and language files. */
  location: string;

  /** Directory containing shared contracts. Defaults to the production's `docs`. */
  skills?: string;
}
