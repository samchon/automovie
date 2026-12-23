import type { IAutoMovieBuiltEnvironment } from "../../architecture/IAutoMovieBuiltEnvironment";
import type { IAutoMovieBuiltRoute } from "../../architecture/IAutoMovieBuiltRoute";

/**
 * Where an agenda's named places stand in a built environment, and how each
 * actor walks between them.
 *
 * Each walk is planned once by `AutoMovieCoreBuiltRoute.plan` from one place to
 * the next, with the actor's radius and height, at the second the walk leaves.
 * It lasts the route's length divided by the actor's speed. A walk the planner
 * refuses fails its job with the planner's findings.
 *
 * @todo Waits for the engine to report the begin, end and impact of any
 *   constraint. Then a declaration with its arguments, or a schedule over
 *   resources, replaces this type.
 */
export interface IAutoMovieMotionAgendaRoutes {
  /**
   * The environment walked through. Its `availableFrom` and `availableStart`
   * seconds are read on the agenda's clock: a walk leaving at agenda second
   * `t` is planned with `at` equal to `t`.
   */
  readonly environment: IAutoMovieBuiltEnvironment;

  /**
   * Each named place by name: every station id, every actor's `from`, every
   * place a patrol names and both ends of every carry.
   */
  readonly places: Readonly<Record<string, IAutoMovieBuiltRoute.IEnd>>;

  /** How each actor walks, by subject id; every actor is listed. */
  readonly walkers: Readonly<Record<string, IAutoMovieMotionAgendaRoutes.IWalker>>;

  /**
   * Ramer–Douglas–Peucker tolerance in metres for each route, as
   * `IAutoMovieBuiltRoute.IProps.tolerance`.
   */
  readonly tolerance: number;
}

/** Parts of {@link IAutoMovieMotionAgendaRoutes}. */
export namespace IAutoMovieMotionAgendaRoutes {
  /** One actor's walking body and pace. */
  export interface IWalker {
    /**
     * Disc radius in metres, as `IAutoMovieBuiltRoute.IProps.radius`.
     *
     * @exclusiveMinimum 0
     */
    readonly radius: number;

    /**
     * Headroom in metres, as `IAutoMovieBuiltRoute.IProps.height`.
     *
     * @minimum 0
     */
    readonly height: number;

    /**
     * Walking speed along the route, in metres per second.
     *
     * @exclusiveMinimum 0
     */
    readonly speed: number;
  }
}
