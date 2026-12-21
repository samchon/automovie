import type { IAutoMovieCompilerRegistry } from "@automovie/interface";

export interface IScheduleFinding extends IAutoMovieCompilerRegistry.IRelative<string> {
  readonly performer?: string;
  readonly act?: string;
  readonly instance?: number;
  readonly axis?: string;
  readonly filmTime?: number;
}
