import type { IAutoMovieModelDraw } from "@automovie/interface";

/** State one effective draw declaration unchanged. */
export function declareDraw<
  Dimension extends string,
  Choices extends object,
>(input: IAutoMovieModelDraw<Dimension, Choices>): IAutoMovieModelDraw<Dimension, Choices> {
  return { ...input };
}
