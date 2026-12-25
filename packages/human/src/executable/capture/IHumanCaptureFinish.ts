/** Scalp hair, brows and lashes on one rendered instance. */
export interface IHumanCaptureFinish {
  /**
   * Pose the brows and lashes on the drawn skin. Call it after every placement. Those
   * that cannot follow stay as they last lay, and standard error names the reason.
   */
  update(): void;

  /** Remove the layers, the last one first. Repeat calls do nothing. */
  dispose(): void;
}
