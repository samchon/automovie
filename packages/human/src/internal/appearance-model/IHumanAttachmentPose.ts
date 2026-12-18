/** Body and probe at one key pose. The arrays hold until the next pose is read. */
export interface IHumanAttachmentPose {
  /** Weight of each body shape by name. */
  readonly weights: ReadonlyMap<string, number>;

  /** Posed body positions. */
  readonly body: Float64Array;

  /** Posed probe positions. */
  readonly probe: Float64Array;
}
