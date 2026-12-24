import type {
  IAutoMovieCompilerFinding,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieModelPublication,
  IAutoMovieCompilerModel as Model,
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import type { prepareRootTracks } from "./prepareRootTracks";
import type { IRetainedProps } from "./retainedProps";
import type { IRig } from "./retainedRigs";

export interface ISolvedPerformance {
  readonly snapshot: IPerformanceSnapshot;
  readonly reader: Reader;
  readonly plans: readonly ReturnType<typeof prepareRootTracks>[];
  readonly rigs: ReadonlyMap<string, IRig>;
  readonly retained: IRetainedProps;
  readonly subjects: ReadonlyMap<string, {
    readonly subject: Reader.ISubject;
    readonly rig?: IRig;
    readonly shapes: readonly IAutoMovieEnvironmentCollisionShape[];
    readonly model: Model.ISource | IAutoMovieModelPublication;
  }>;
  readonly notes: readonly Motion.IPlacedError[];
  readonly errors: readonly IAutoMovieCompilerFinding[];
  readonly travelErrors: readonly IAutoMovieCompilerFinding[];
  readonly end: number;
  readonly hasDomains: boolean;
  readonly hasGroups: boolean;
  readonly hasPassages: boolean;
  readonly pendingCount: number;
}
