/**
 * One kind's wall thickness in metres, colour and mass in kilograms.
 */
export interface IStageFootwearProfile {
  /**
   * The upper's wall thickness, metres.
   */
  thickness: number;

  /**
   * The drawn colour.
   */
  tint: string;

  /**
   * The mass, kilograms.
   */
  mass: number;
}
