import type {
  IAutoMovieShotBuildContext,
  IAutoMovieSubjectContribution,
} from "@automovie/interface";

import { AutoMovieCoreSubject } from "./AutoMovieCoreSubject";
import { AutoMovieCoreSubjects } from "./AutoMovieCoreSubjects";

/**
 * A subject that is a collection of subjects.
 *
 * `render` composes the members by default. A group adding its own contribution
 * overrides `render` and merges it with `super.render`. Membership is not
 * checked for cycles; a group holding itself recurses until the stack
 * overflows.
 */
export abstract class AutoMovieCoreSubjectGroup<
  TDesign,
  TMember extends AutoMovieCoreSubject<unknown>,
> extends AutoMovieCoreSubject<TDesign> {
  /**
   * The subjects this group holds, in a stable order.
   *
   * This order is the merge order, so it fixes the bytes of the shot program.
   */
  public abstract members(): readonly TMember[];

  /**
   * Merge every member's contribution in member order.
   *
   * Nothing is cached; each call renders the whole subtree again.
   */
  public render(
    context: IAutoMovieShotBuildContext,
  ): IAutoMovieSubjectContribution {
    return AutoMovieCoreSubjects.mergeContributions(
      this.members().map((member: TMember): IAutoMovieSubjectContribution =>
        member.render(context),
      ),
    );
  }
}
