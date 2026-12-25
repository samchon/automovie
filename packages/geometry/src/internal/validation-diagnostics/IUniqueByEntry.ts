/** One identity/path row scanned in order for duplicate-id admission. */
export interface IUniqueByEntry {
  /** Extracted id. */
  id: string;

  /** Exact finding location for this occurrence when an earlier id matches. */
  path: string;
}
