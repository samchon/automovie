/**
 * Borrowed big-endian font bytes and the place that a finding gives them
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
   * What the bytes are: `font`, or the tag of a table such as `head`.
   */
  readonly name: string;
}
