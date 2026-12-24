/** Whether every number of a statement stays within what is asked between two seconds. */
export interface IEnclosed {
  /** Whether a bound shows it. */
  readonly holds: boolean;

  /** Greatest count of tolerances by which a bound reaches beyond both values that were read. */
  readonly slack: number;
}
