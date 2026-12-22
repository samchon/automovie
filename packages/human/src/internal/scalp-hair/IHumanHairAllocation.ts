/** Cards of one cut. */
export interface IHumanHairAllocation {
  /**
   * Cards combed over the head.
   *
   * @type uint32
   * @minimum 1
   */
  readonly count: number;

  /** Full width of a combed card, metres. */
  readonly width: number;

  /**
   * Steps of a straight combed guide. The default is 19, the 20 points of
   * CharBaby's length-locked comb.
   *
   * @type uint32
   * @minimum 1
   */
  readonly steps?: number;

  /** Cards lying flat on the scalp under the combed ones. */
  readonly base?: {
    /**
     * @type uint32
     * @minimum 1
     */
    readonly count: number;

    /** Full width, metres. */
    readonly width: number;
  };
}
