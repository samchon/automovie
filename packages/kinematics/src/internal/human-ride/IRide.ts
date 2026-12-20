import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieJointPose,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalTrack } from "../human-goals/IGoalTrack";

export type RideState = Pick<Reader.ISubject, "root" | "velocity" | "angularVelocity"> & {
  readonly legs?: readonly IAutoMovieJointPose[];
};
export type RideRoot = (instant: Reader.IInstant) => Result<RideState | null, Finding, null>;

export interface IRide {
  readonly roots: ReadonlyMap<string, RideRoot>;
  readonly arms: readonly IGoalTrack[];
  readonly contacts: readonly Reader.IContact[];
  readonly consumed: ReadonlySet<IHumanAction.Part>;
}
