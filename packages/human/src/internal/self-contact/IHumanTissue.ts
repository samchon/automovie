/** Soft tissue between a place of the skin and the bone below it. */
export interface IHumanTissue {
  /**
   * Way from the skin to the bone, metres. A part that is bone, tooth or
   * another stiff matter to its surface has 0.
   *
   * @minimum 0
   */
  readonly thickness: number;

  /**
   * Greatest share of that way by which the tissue can be pressed together.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly share: number;
}
