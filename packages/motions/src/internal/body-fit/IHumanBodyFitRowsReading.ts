import type { IHumanFitGoalsReading } from "./goals/IHumanFitGoalsReading";
import type { IHumanFloorReadingReading } from "../floor-support/IHumanFloorReadingReading";
import type { IReading2 } from "./i-human-body-fit-rows-reading/IReading2";

/**
 * A posture's reading for a fit, with its balance when the fit keeps one.
 */
export type IHumanBodyFitRowsReading = IHumanFloorReadingReading &
  IHumanFitGoalsReading &
  IReading2;
