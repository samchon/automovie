import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IGoalTrack } from "../human-goals/IGoalTrack";

export interface IInterceptPlan {
  readonly arms: readonly IGoalTrack[];
  readonly custody?: Reader.ICustody;
  readonly contacts: readonly Reader.IContact[];
  placed(id: string, instant: Reader.IInstant): Frame | null;
}
