/** What a file of `writeArrayArchive` holds. */
export interface IOpenArchive {
  /** The document as it was written. */
  readonly document: unknown;

  /** The texts beside it. */
  readonly metadata: Readonly<Record<string, string>>;
}
