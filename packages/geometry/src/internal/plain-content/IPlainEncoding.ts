/** A value as bytes. */
export interface IPlainEncoding {
  readonly bytes: Uint8Array;

  /** Every buffer behind the value, with the bytes of the whole buffer. */
  readonly owners: ReadonlyMap<object, number>;
}
