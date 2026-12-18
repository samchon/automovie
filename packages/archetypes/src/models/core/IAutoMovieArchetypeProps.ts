import type { IAutoMovieCompiledModel } from "@automovie/interface";

/**
 * A compiled model at rest, which `AutoMovieArchetype` reads as
 * `AutoMovieArchetype.IProps`.
 *
 * @template Id The archetype's affordance ids, a closed union the producer
 *   declares.
 * @template Dimension The archetype's free dimensions, a closed union the
 *   producer declares.
 * @template Physical Mass properties of a solid or null for a visual-only
 *   archetype.
 */
export interface IAutoMovieArchetypeProps<
  Id extends string,
  Dimension extends string,
  Physical extends IAutoMovieCompiledModel.IMassProperties | null =
    IAutoMovieCompiledModel.IMassProperties,
> extends Omit<IAutoMovieCompiledModel<Id, Dimension>, "properties"> {
  /** Mass, centre of mass and inertia, or null for a visual-only archetype. */
  properties: Physical;
}
