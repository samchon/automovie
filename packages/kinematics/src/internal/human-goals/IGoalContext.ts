import type { IAutoMovieMotionInterval, IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IStrikeLocator } from "../human-strike/IStrikeLocator";
import type { TraceEntry } from "../human-trace/TraceEntry";
import type { IRetainedProps } from "../performance/retainedProps";
import type { Rigs } from "../performance/retainedRigs";
import type { ICustodyPlan } from "../human-custody/ICustodyPlan";

export interface IGoalContext {
  readonly handlebars?: ICustodyPlan["handlebars"];
  readonly rigs: Rigs;
  readonly props: IRetainedProps;
  readonly declarations: ReadonlyMap<string, IRetainedProps["declarations"][number]>;
  readonly actors: ReadonlySet<string>;
  readonly driven: ReadonlyMap<string, ReadonlyMap<string, readonly IAutoMovieMotionInterval[]>>;
  readonly custody?: readonly Reader.ICustody[];
  readonly solvedSpins?: ReadonlyMap<object, number>;
  readonly refineInitialGrip?: ICustodyPlan["refineInitialGrip"];
  readonly locators?: readonly IStrikeLocator[];
  readonly terminal: number;
  readonly traceEntry?: TraceEntry;
  base(performer: string, instant: Reader.IInstant): Reader.ISubject | undefined;
}
