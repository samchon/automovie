/** What is known of a value that was answered and is therefore never changed. */
export interface IKept {
  /** Digest of its content, made when it is first asked for. */
  readonly digest: string;

  /** The value itself and every buffer behind it, with their bytes. */
  readonly owners: ReadonlyMap<object, number>;
}
