/** Hold each chain's tip still while the source's tip is planted. */
export interface IAutoMovieCoreMotionRetargetChainsPlant {
  /** Selects the plant operation. */
  type: "plant";

  /** The chains' names. */
  chains: readonly string[];

  /**
   * Maximum source tip speed in metres per second.
   *
   * @minimum 0
   */
  speed: number;

  /** Target ground Y in metres. Omit to hold the tip at its opening height. */
  ground?: number;

  /**
   * Source ground Y in metres. Defaults to ground. Without either plane
   * the operation holds slow tips at any height, including hands.
   */
  sourceGround?: number;

  /**
   * Maximum height above the source plane in metres. Defaults to 0.02.
   *
   * @minimum 0
   */
  tolerance?: number;

  /**
   * Seconds a plant blends in and out, not negative; 0.1 when absent.
   *
   * @minimum 0
   */
  blend?: number;
}
