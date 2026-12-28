import type { IPlainPart } from "./IPlainPart";

/** A value as bytes. */
export interface IPlainEncoding {
  readonly bytes: Uint8Array;

  /** Every buffer behind the value, with the bytes of the whole buffer. */
  readonly owners: ReadonlyMap<object, number>;

  /**
   * Objects of the value that stand in the bytes by a digest, and those written in full around them,
   * each behind what lies in it. An object by itself has none, and an encoding that names no part
   * has none either.
   */
  readonly parts: readonly IPlainPart[];
}
