/** An accent of a placed line. */
export interface ISpokenAccent {
  /** The film second its syllable peaks. */
  readonly second: number;

  /** 1 is the strongest accent of the voice. */
  readonly strength: number;
}
