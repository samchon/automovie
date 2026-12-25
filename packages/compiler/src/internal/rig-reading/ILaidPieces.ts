/** Flat pieces that lie on each other. */
export interface ILaidPieces {
  /** World `XYZ` triples per draw vertex, metres, with `+Y` up. */
  readonly positions: Float64Array;

  /** The widest seam that is still open. */
  readonly gap: {
    /** Metres between its two sides in the plane. */
    readonly distance: number;

    /** A piece at its place, or `null` where none is open. */
    readonly piece: string | null;
  };
}
