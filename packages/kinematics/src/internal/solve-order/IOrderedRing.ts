/** Slots that need each other, in the place at which they come. */
export interface IOrderedRing {
  /** The slots, rising. A slot that is in no ring stands alone. */
  readonly members: readonly number[];

  /** Places of what it needs, rising. All are smaller than its own. */
  readonly after: readonly number[];
}
