/** Producer and ordered consumer indices into one preparation's caller intervals. */
export interface IHumanPreparationPayload {
  readonly name: string;
  /** Exact admitted input key, retained when a later stage fails. */
  readonly identity?: string;
  /**
   * Logical payload size in bytes.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly bytes: number;
  /**
   * Zero-based caller interval that produced the value.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly producer: number;

  /** First and last entries bound observed use. Empty if preparation stopped first. */
  readonly consumers: number[];
}
