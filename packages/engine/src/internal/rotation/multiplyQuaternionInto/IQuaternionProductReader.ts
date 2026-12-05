import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * A raw Hamilton product read without an output record.
 */
export type IQuaternionProductReader = <Result, Context>(
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
  visit: (
    x: number,
    y: number,
    z: number,
    w: number,
    context: Context,
  ) => Result,
  context: Context,
) => Result;
