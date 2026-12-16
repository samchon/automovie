/** Hold each chain's tip still while the source's tip is planted. */
export interface IAutoMovieCoreMotionRetargetChainsPlant {
  /** Selects the plant operation. */
  type: "plant";

  /** The chains' names. */
  chains: readonly string[];

  /** The source tip's speed it counts as planted under, metres per second. */
  speed: number;

  /** The ground's height; the tip's own plane when absent. */
  ground?: number;

  /**
   * Seconds a plant blends in and out, not negative; 0.1 when absent.
   *
   * @minimum 0
   */
  blend?: number;
}
