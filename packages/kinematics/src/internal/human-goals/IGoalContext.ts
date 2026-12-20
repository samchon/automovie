import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IRetainedProps } from "../performance/retainedProps";
import type { Rigs } from "../performance/retainedRigs";

export interface IGoalContext {
  readonly rigs: Rigs;
  readonly props: IRetainedProps;
  readonly actors: ReadonlySet<string>;
  readonly driven: ReadonlyMap<string, ReadonlySet<string>>;
  base(performer: string, instant: Reader.IInstant): Reader.ISubject | undefined;
}
