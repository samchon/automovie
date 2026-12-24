/** A distance that can be covered in a time, and what bounds it. */
export interface ICover {
  /** Metres in a straight line. */
  readonly distance: number;

  /**
   * What bounds it: the greatest speed, the greatest change of speed, or the time that is
   * wanted.
   */
  readonly limit: "speed" | "change" | "wish";
}
