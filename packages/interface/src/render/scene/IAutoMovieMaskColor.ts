/** The colour that one object has in a mask of a scene without a palette. */
export interface IAutoMovieMaskColor {
  /**
   * The declared id of the object, or its name where it has none. An object that repeats a
   * name has `#` and its number among them after it.
   */
  address: string;

  /** Its exact colour, such as `#3FA2C0`. */
  color: string;
}
