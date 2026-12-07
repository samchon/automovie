export interface ILevelProductionDialogueLineProps {
  /**
   * Line id, for refusals.
   */
  id: string;

  /**
   * Mono samples at 48 kHz.
   */
  samples: ArrayLike<number>;

  /**
   * Edge fade the mixer applies to sample `index` of the line.
   */
  fade: (index: number) => number;

  /**
   * Dialogue target in LUFS.
   */
  targetLufs: number;
}
