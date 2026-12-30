import type { IAutoMovieVector3 } from "@automovie/interface";

/** One axis of the chain from a stop point back to its driver, in the rest frame. */
export interface IStopAxis {
  readonly id: string;
  readonly origin: IAutoMovieVector3;
  readonly direction: IAutoMovieVector3;
  readonly turns: boolean;
  readonly home: number;
}
