/** A snowboard deck's sectional shape, metres. */
export interface ISnowboardForm {
  /** The width a third of the length from each end. */
  hip: number;

  /** The width at each end. */
  tip: number;

  /** The deck's thickness. */
  thickness: number;

  /** How far each end stands above the middle. */
  rise: number;
}
