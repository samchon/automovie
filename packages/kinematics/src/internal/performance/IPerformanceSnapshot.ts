import type {
  IAutoMovieBodyMeasure,
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerSelection,
  IAutoMovieMotionPerformance as Performance,
} from "@automovie/interface";

import type { IPerformanceTiming } from "./IPerformanceTiming";
import type { scheduleGazes } from "./scheduleGazes";

export interface IPerformanceSnapshot {
  /** A throwing prefix resolves launch facts without playing the subsequent trajectory. */
  readonly releaseOnly?: boolean;
  readonly selection: IAutoMovieCompilerSelection<"performance">;
  readonly timing: IPerformanceTiming;
  readonly gazes?: NonNullable<ReturnType<typeof scheduleGazes>["value"]>;
  readonly performers: readonly (Context.IData<Pick<Performance.IPerformer, "id" | "source" | "pose" | "skins" | "profile">> &
    { readonly measures?: readonly (keyof IAutoMovieBodyMeasure)[] })[];
  readonly environment: Context.IData<Performance["environment"]>;
  readonly round?: readonly string[];
  readonly domainActors?: readonly string[];
  readonly simulations: Context.IData<NonNullable<Performance["simulations"]>>;
  readonly props: Context.IData<NonNullable<Performance["props"]>>;
  readonly groupContacts: Context.IData<NonNullable<Performance["groupContacts"]>>;
  readonly forces: Context.IData<NonNullable<Performance["forces"]>>;
}
