import type { HumanVerdictWaterParam } from "./HumanVerdictWaterParam";

/**
 * An action's params as the water reading sees them.
 */
export interface IHumanVerdictWatered {
  /**
   * The water, by its surface's world height or as the water itself.
   */
  water?: HumanVerdictWaterParam;
}
