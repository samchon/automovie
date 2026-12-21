import type {
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IGoalTrack } from "../human-goals/IGoalTrack";

export interface IInterceptPlan {
  readonly arms: readonly IGoalTrack[];
  readonly custody?: Reader.ICustody;
  readonly contacts: readonly Reader.IContact[];
  placed(id: string, instant: Reader.IInstant): Frame | null;
}
