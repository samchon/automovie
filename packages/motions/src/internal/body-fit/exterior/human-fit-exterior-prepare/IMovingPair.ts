import type { IObstacle } from "./IObstacle";
import type { MeasurePair } from "./MeasurePair";

/**
 * An ordinary obstacle of one moving shape.
 */
export interface IMovingPair {
  obstacle: IObstacle;
  measure: MeasurePair;
}
