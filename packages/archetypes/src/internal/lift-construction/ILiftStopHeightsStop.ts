/*
 * The resolved layout record shared by lift geometry and clip lowering.
 */
/**
 * One stop of an upright shaft in its authored local frame. The model and
 * clip builders share the stop name and admitted metre height.
 */
export interface ILiftStopHeightsStop {
  /**
   * Unique stop name within the lift.
   */
  id: string;

  /**
   * Elevation of the cab sill in shaft-local metres.
   */
  height: number;
}
