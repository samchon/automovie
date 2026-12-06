/**
 * The carrier fade of an overlay that ends.
 */
export interface IRelease {
  /** Its weight. */
  weight: number;

  /** Whether the joints the next overlay claims keep theirs. */
  retains: boolean;
}
