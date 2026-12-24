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
   * The author's choice.
   *
   * An unresolved choice needs a seed or the draw's unseeded policy.
   * For a name outside `options` the axis takes its first option that fits, and a
   * finding gives those that exist.
   */
  value?: Name | undefined;

  /**
   * Every available option by name, considered in UTF-16 code unit order.
   *
   * Before drawing, exclude options that cannot admit the supplied choices
   * and measurements. Check each candidate's required inputs, band overlaps
   * and ownership by fixed figures or laws. Only exclude a candidate when
   * its incompatibility is established without sampling. Report the causes
   * if none remain. Never substitute another option for an explicit choice
   * or draw again after a failed realization.
   */
  options: Readonly<Record<Name, IAutoMovieModelOption<Dimension>>>;
}
