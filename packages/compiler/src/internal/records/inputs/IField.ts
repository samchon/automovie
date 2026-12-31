/** One field of a declaration. An equal field keeps its object across edits. */
export interface IField {
  /** A reader can remember equality without retaining the digest's source. */
  readonly token?: object;
  readonly digest: string;
}
