import type {
  IHumanBodyFitMeritEvaluation,
} from "../IHumanBodyFitMeritEvaluation";
import type { IHumanFitExteriorPair } from "../exterior/IHumanFitExteriorPair";

/**
 * An iterate's reading for the loop (`HumanBodyFitMerit`).
 */
export type IEvaluation = IHumanBodyFitMeritEvaluation & {
  /**
   * The active signed exterior gaps of this same pose.
   */
  exterior?: readonly IHumanFitExteriorPair[];
};
