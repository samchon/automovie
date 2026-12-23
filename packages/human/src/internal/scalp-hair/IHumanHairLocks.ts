/** Which lock every hair of a cut was hung in. */
export interface IHumanHairLocks {
  /** Lock of each hair. */
  readonly of: Uint32Array;

  /** Side of the part of each hair, minus one, one, or zero behind its end. */
  readonly sides: Int8Array;

  /** One for a hair that belongs to no lock: short at the hairline, or loose. */
  readonly singles: Uint8Array;
}
