import type { IAutoMovieModelReader } from "@automovie/interface";

/** One moment of a sweep and every coordinate at it. */
export interface ISweepMoment {
  readonly phase: number;
  readonly state: IAutoMovieModelReader.IState;
}
