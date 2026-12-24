/** What is known of a value that was answered and is therefore never changed. */
export interface IKept {
  /** Digest that stands for it in another value, made when it is first asked for. Null: it is written in full. */
  readonly digest: string | null;

  /** The value itself and every buffer behind it, with their bytes. */
  readonly owners: ReadonlyMap<object, number>;
}
