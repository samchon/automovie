import type { IAutoMovieRoutePlan } from "../../environment/IAutoMovieRoutePlan";

/**
 * Where an agenda's named places stand in a scene, and how each actor goes
 * between them.
 *
 * Each way is planned once by `AutoMovieGeometryRoutePlan.plan` from one place to
 * the next with the actor's body, at the second the actor leaves: a way that leaves
 * at agenda second `t` is planned with {@link IAutoMovieRoutePlan.IProps.at} equal to
 * `t`. It lasts the route's length divided by the
 * actor's speed. A way that the planner refuses fails its job with the planner's
 * finding.
 *
 * @todo Waits for the engine to report the begin, end and impact of any
 *   constraint. Then a declaration with its arguments, or a schedule over
 *   resources, replaces this type.
 */
export interface IAutoMovieMotionAgendaRoutes {
  /**
   * What the actors go through, as {@link IAutoMovieRoutePlan.IProps.scene}. Its
   * seconds are read on the agenda's clock.
   */
  readonly scene: readonly IAutoMovieRoutePlan.IStanding[];

  /**
   * Each named place by name: every station id, every actor's `from`, every
   * place a patrol names and both ends of every carry.
   */
  readonly places: Readonly<Record<string, IAutoMovieRoutePlan.IPlacement>>;

  /** How each actor goes, by subject id; every actor is listed. */
  readonly walkers: Readonly<Record<string, IAutoMovieMotionAgendaRoutes.IWalker>>;

  /**
   * Metres between placements of each search, as
   * {@link IAutoMovieRoutePlan.IProps.spacing}.
   *
   * @exclusiveMinimum 0
   */
  readonly spacing: number;

  /**
   * Greatest number of placements of each search, as
   * {@link IAutoMovieRoutePlan.IProps.most}.
   *
   * @type uint32
   * @minimum 1
   */
  readonly most: number;
}

/** Parts of {@link IAutoMovieMotionAgendaRoutes}. */
export namespace IAutoMovieMotionAgendaRoutes {
  /** One actor's body and pace. */
  export interface IWalker {
    /** What goes and what it can do. */
    readonly body: IAutoMovieRoutePlan.IBody;

    /**
     * Speed along the route, in metres per second.
     *
     * @exclusiveMinimum 0
     */
    readonly speed: number;
  }
}
