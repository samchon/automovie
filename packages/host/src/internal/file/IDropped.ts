/** What bringing stored entries within a limit did. */
export interface IDropped<T> {
  /** The entries that are gone. */
  readonly dropped: readonly T[];

  /** The entries beyond the limit that stay because something uses them. */
  readonly inUse: readonly T[];
}
