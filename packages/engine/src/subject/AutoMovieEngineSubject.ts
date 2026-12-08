import type {
  IAutoMovieShotBuildContext,
  IAutoMovieSubjectContribution,
} from "@automovie/interface";

/**
 * One thing in a production: a performer, a prop, a place or a population.
 *
 * A subject checks its constraints at construction, exposes its motions as
 * methods, answers questions through utilities that delegate to the engine, and
 * states in `render` what it puts into a shot. `design` is the only path to the
 * compile sandbox. The base class enforces none of this; each subclass keeps
 * it.
 */
export abstract class AutoMovieEngineSubject<TDesign> {
  /** Stable identity this subject is cited by. */
  public abstract readonly id: string;

  /**
   * The tracked record the builder reads.
   *
   * Equal constructor inputs must return byte-identical records on every call.
   * The base class neither checks nor caches the result.
   */
  public abstract design(): TDesign;

  /**
   * What this subject puts into a shot.
   *
   * Read model groups, the world and population runtimes from the context.
   * `AutoMovieEngineSubjects.mergeContributions` copies the returned arrays.
   */
  public abstract render(
    context: IAutoMovieShotBuildContext,
  ): IAutoMovieSubjectContribution;
}
