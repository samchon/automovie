import type { IAutoMovieMotionInterval, IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IRetainedProps } from "../performance/retainedProps";
import type { Rigs } from "../performance/retainedRigs";

export interface IGoalContext {
  readonly rigs: Rigs;
  readonly props: IRetainedProps;
  readonly declarations: ReadonlyMap<string, IRetainedProps["declarations"][number]>;
  readonly actors: ReadonlySet<string>;
  readonly driven: ReadonlyMap<string, ReadonlyMap<string, readonly IAutoMovieMotionInterval[]>>;
  readonly custody?: readonly Reader.ICustody[];
  readonly terminal: number;
  base(performer: string, instant: Reader.IInstant): Reader.ISubject | undefined;
}
