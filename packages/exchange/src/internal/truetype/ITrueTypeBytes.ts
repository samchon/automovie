/**
 * Borrowed big-endian font bytes and the name a refusal gives them
 * (ISO/IEC 14496-22 §4.2).
 */
export interface ITrueTypeBytes {
  /**
   * The borrowed font or table bytes; offsets are relative to their start.
   */
  readonly bytes: Uint8Array;

  /**
   * Big-endian view over exactly the borrowed bytes.
   */
  readonly view: DataView;

  /**
   * What the bytes are, such as `font` or `"head" table`, named by a refusal.
   */
  readonly name: string;
}
