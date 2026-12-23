/** A tone of a fixed length. */
export interface IEventTone {
  readonly seconds: number;
  /** Unit level at a time in seconds, which is a share of the length, with one noise value. */
  readonly sample: (seconds: number, share: number, noise: number) => number;
}
