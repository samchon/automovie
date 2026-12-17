import type {
  IAutoMovieArchetypeError,
  IAutoMovieModelDimensions,
  IAutoMovieModelDraw,
  IAutoMovieResult,
} from "@automovie/interface";

import { drawModel } from "../internal/model-compiler/drawModel";

/** Computes models from what their families declare. */
export namespace AutoMovieCoreModelCompiler {
  /**
   * Decide a variant's dimensions and choices.
   *
   * Every choice and dimension has its own random stream under the seed, so a
   * fixed value changes no other, except those a constraint couples to it. All
   * findings are collected.
   *
   * @template Dimension The family's dimensions.
   * @template Choices The option names of each axis, by axis.
   * @param draw What the family lets vary, the author's values and the seed.
   * @returns The decided dimensions, or every refused input.
   * @throws {Error} If a band's unit differs from the dimension's declared one.
   */
  export function draw<
    Dimension extends string,
    Choices extends object = Record<string, string>,
  >(
    draw: IAutoMovieModelDraw<Dimension, Choices>,
  ): IAutoMovieResult<
    IAutoMovieModelDimensions<Dimension, Choices>,
    IAutoMovieArchetypeError,
    null
  > {
    // Names are data here: the draw returns the names it was given.
    return drawModel(
      draw as unknown as IAutoMovieModelDraw,
    ) as unknown as IAutoMovieResult<
      IAutoMovieModelDimensions<Dimension, Choices>,
      IAutoMovieArchetypeError,
      null
    >;
  }
}
