/** The forms an author picks for a kind of hand tool, none of them a size. */
export interface IHandToolOptions {
  hammer: {
    /**
     * What stands behind the striking face: a split `claw`, the default, a
     * `ball`, or nothing on a `plain` block.
     */
    peen?: "claw" | "ball" | "plain";
  };
  saw: {
    /**
     * Teeth along the blade; 120 when absent.
     *
     * @type uint32
     * @minimum 1
     */
    teeth?: number;
  };
  screwdriver: {
    /** The point that enters the screw: a `cross`, the default, or a flat `slot`. */
    tip?: "cross" | "slot";
  };
  fork: {
    /**
     * Tines of the fork; 4 when absent.
     *
     * @type uint32
     * @minimum 2
     */
    tines?: number;

    /** A gap between two tines, in widths of one; 1 when absent. */
    tineGap?: number;
  };
  spoon: object;
  ladle: object;
  knife: object;
  primingWire: object;
}
