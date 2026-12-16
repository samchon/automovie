/** One glTF document in a standalone or editorial delivery. */
export interface IGltfDocument<T> {
  /** Empty or a portable directory ending in a slash. */
  readonly prefix: string;
  /** Prepared content or final layout. */
  readonly value: T;
}
