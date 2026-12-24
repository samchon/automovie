/** The hand's lengths as shares of its measures. */
export interface IHumanHandProportions {
  /**
   * Each finger's PIP and DIP joints from its web as shares of its web-to-tip length, index to little.
   */
  readonly joints: readonly (readonly [pip: number, dip: number])[];

  /** Each finger's length from its web to its tip over the middle finger's, index to little. */
  readonly external: readonly number[];

  /** The thumb's proximal phalanx as a share of its length from the MCP to the tip. */
  readonly thumbProximal: number;

  /** Length of the thumb over that of the hand, women then men: an unmeasured thumb follows its hand. */
  readonly thumb: readonly [woman: number, man: number];
}
