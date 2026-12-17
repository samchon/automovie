import type { IAutoMovieModelOption } from "./IAutoMovieModelOption";

/**
 * One discrete choice a variant is made by, such as its kind or catalogue size.
 *
 * @template Dimension The family's dimensions.
 * @template Name The options' names.
 */
export interface IAutoMovieModelChoice<
  Dimension extends string = string,
  Name extends string = string,
> {
  /**
   * The author's choice. Absent, the seed draws one; without a seed the first
   * option is taken. A name outside `options` is refused with those that exist.
   */
  value?: Name | undefined;

  /** Every available option by name, in drawing order. */
  options: Readonly<Record<Name, IAutoMovieModelOption<Dimension>>>;
}
