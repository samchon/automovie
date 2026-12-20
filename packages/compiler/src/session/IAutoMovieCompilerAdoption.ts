/** Receipt for verified bytes adopted by the active entry. */
export interface IAutoMovieCompilerAdoption {
  readonly type: "restored" | "rebuilt";

  /** Immutable address of the verified bytes adopted by this entry. */
  readonly address: string;

  /**
   * Verified payload size in bytes.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly size: number;
}
