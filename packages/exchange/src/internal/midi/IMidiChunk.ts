/** One chunk of a Standard MIDI File, cut at the end of the file. */
export interface IMidiChunk {
  /** Its four characters, such as `MTrk`. */
  readonly id: string;

  /** First byte of its data. */
  readonly start: number;

  /** First byte after its data. */
  readonly end: number;

  /** Bytes that it states but the file lacks. */
  readonly missing: number;
}
