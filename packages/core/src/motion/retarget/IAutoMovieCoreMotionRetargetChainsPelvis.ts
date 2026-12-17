/** Carry the pelvis's travel, scaled by the legs' length. */
export interface IAutoMovieCoreMotionRetargetChainsPelvis {
  /** Selects the pelvis operation. */
  type: "pelvis";

  /** The source's pelvis bone. */
  source: string;

  /** The target's pelvis bone. */
  target: string;

  /** The horizontal scale; the legs' length ratio when absent. */
  horizontal?: number;

  /** The vertical scale; the legs' length ratio when absent. */
  vertical?: number;

  /**
   * For root pelvis bones, scale downward travel by the ratio of standing
   * crotch heights and copy upward travel in metres. Overrides vertical.
   * Omit to scale both directions by vertical.
   */
  floor?: IAutoMovieCoreMotionRetargetChainsPelvis.IFloor;
}

export namespace IAutoMovieCoreMotionRetargetChainsPelvis {
  /** Measured standing clearances above each rig's floor, in metres. */
  export interface IFloor {
    /**
     * Source crotch height.
     *
     * @exclusiveMinimum 0
     */
    sourceHeight: number;

    /**
     * Target crotch height.
     *
     * @exclusiveMinimum 0
     */
    targetHeight: number;

    /**
     * Fade from proportional descent at the floor to absolute travel at
     * this source crotch height in metres. Omit for proportional descent
     * throughout the crouch.
     *
     * @exclusiveMinimum 0
     */
    falloffHeight?: number;
  }
}
