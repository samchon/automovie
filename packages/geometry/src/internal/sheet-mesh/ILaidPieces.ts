/** Flat cloth pieces laid onto one another in the horizontal plane. */
export interface ILaidPieces {
  /** World `XYZ` triples per draw vertex, metres, with `+Y` up. */
  readonly positions: Float64Array;

  /** The widest seam that remains open in the flat layout. */
  readonly gap: {
    /** Metres between the seam's two sides in the plane. */
    readonly distance: number;

    /** One piece at the open seam, or `null` when no seam stays open. */
    readonly piece: string | null;
  };
}
