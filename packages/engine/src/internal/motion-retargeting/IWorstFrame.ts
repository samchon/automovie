import type { IEffectorResidual } from "./IEffectorResidual";

/**
 * An effector's worst frame.
 */
export interface IWorstFrame extends IEffectorResidual {
  index: number;
}
