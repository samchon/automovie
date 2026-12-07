/** Panel dimensions in metres for a body lying in the model's XZ plane. */
export interface IStationeryDrawPanel {
  /** Extent across the panel along X in metres. */
  width: number;

  /** Extent from the head toward the near edge along Z in metres. */
  length: number;

  /** Height of the panel's upper face above its bottom plane, in metres. */
  thick: number;
}
