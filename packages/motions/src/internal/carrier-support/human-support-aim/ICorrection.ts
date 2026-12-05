/** The turn from the carried line of an aim to the wanted one at a second. */
export interface ICorrection {
  /** The turn about the vertical, degrees, positive toward the performer's left. */
  yaw: number;

  /** The rise, degrees, positive up. */
  pitch: number;
}
