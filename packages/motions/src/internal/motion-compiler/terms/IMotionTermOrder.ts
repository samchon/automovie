import type { IAutoMovieDependencyPlan } from "@automovie/interface";

/** The order in which a performer's terms are solved. */
export interface IMotionTermOrder {
  /**
   * Terms to solve together, by their places in the given list and in the order
   * they are stated. Most groups hold one term.
   */
  readonly groups: readonly (readonly number[])[];

  /**
   * The order of the groups, by their places in `groups`: each follows the
   * groups it reads. It selects what a demanded group needs and what a changed
   * group affects.
   */
  readonly plan: IAutoMovieDependencyPlan;
}
