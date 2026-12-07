import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPlant as IHumanSupportStepPlantsPlant } from "../human-support-step-plants/IPlant";

/**
 * A plant as the step carries it: its window in seconds of the step, the ratios
 * between it and the plant before, and the readers of its point's place and its
 * support's turn at a second.
 */
export interface IBore {
  plant: IHumanSupportStepPlantsPlant;
  start: number;
  end: number;
  gap: number;
  borne(t: number, point: IAutoMovieVector3): IAutoMovieVector3;
  turned(t: number): number;
}
