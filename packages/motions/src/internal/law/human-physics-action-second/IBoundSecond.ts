/** The `kind: "second"` variant of `Bound`. */
export interface IBoundSecond {
  /**
   * A start, end or resolved external instant.
   */
  kind: "second";

  /**
   * Its action-local second.
   */
  value: number;
}
