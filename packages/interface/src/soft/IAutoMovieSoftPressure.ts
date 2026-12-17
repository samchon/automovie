/** The pressure of an enclosed soft volume. */
export interface IAutoMovieSoftPressure {
  /**
   * The amount of gas times its constant and temperature, newton metres, not
   * negative: pressure is this over the enclosed volume.
   *
   * @minimum 0
   */
  amount: number;

  /**
   * The pressure outside, pascals, not negative.
   *
   * @minimum 0
   */
  ambient: number;

  /**
   * How the lattice closes: `tube` joins its first and last columns and caps
   * its end rows, and `sphere` joins the columns and gathers each end row to a
   * pole.
   */
  closure: "tube" | "sphere";
}
