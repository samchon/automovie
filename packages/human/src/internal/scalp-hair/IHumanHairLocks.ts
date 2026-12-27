/** Which lock every hair of a cut was hung in. */
export interface IHumanHairLocks {
  /** Lock of each hair. */
  readonly of: Uint32Array;

  /**
   * Side of the parts of each hair, minus one, one, or zero behind the end of a
   * part. Up to five parts use balanced ternary. Longer sequences
   * keep a separate digit for each part.
   */
  readonly sides: Int8Array | readonly string[];

  /**
   * One for a hair that is drawn by itself: short at the hairline, loose, or wound
   * tighter than a strip of hair can follow, as in a curl or a rope.
   */
  readonly singles: Uint8Array;

  /**
   * One for a hair of a mass that is closed inside, also when it is drawn by itself. Zero
   * for one that shows the scalp or stands apart: clipped, loose, standing or thin hair.
   */
  readonly massed: Uint8Array;

  /** One for a hair that is gathered to a tie. */
  readonly tied: Uint8Array;
}
