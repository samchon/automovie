/** What a store knows of an object that lies in kept answers. */
export interface IIndexedPart {
  /** The digest that stands for it in another value, or null where it is written in full. */
  readonly digest: string | null;

  /** The bytes by which it is written in full. */
  readonly bytes: Uint8Array | undefined;

  /** Indexed objects that lie in one that is written in full. */
  readonly inner: readonly object[];

  /** How many kept answers hold it. */
  references: number;
}
