import type {
  IAutoMoviePlacedContinuity,
  IAutoMovieSceneCollision,
  IAutoMovieSweptCollision,
} from "..";

/** Measurements of geometry that is already placed in the world, independent of a film edit. */
export interface IAutoMovieCompilerInspection {
  /** Compare successive transforms, steps or custody observations. */
  continuity(
    request: IAutoMoviePlacedContinuity.IProps,
  ): IAutoMoviePlacedContinuity.IResult;

  /** Examine the full interval of two rigid bodies of any shape that slide and turn evenly. */
  sweep(
    request: IAutoMovieSweptCollision.IProps,
  ): IAutoMovieSweptCollision.IResult;

  /** Compare one placed layer within its budget and report every unresolved pair. */
  scene(
    request: Omit<IAutoMovieSceneCollision.IProps, "geometry">,
    exclusions?: ReadonlyMap<string, ReadonlySet<string>>,
  ): IAutoMovieSceneCollision.IResult;

  /**
   * Tightest whole-part depth per unordered pair at a layer-local second.
   *
   * Index by the lexicographically earlier id first. Joint-scoped permissions
   * require a matching surface witness and never authorize the entire part.
   */
  allowances(
    allowances: readonly IAutoMovieSceneCollision.IAllowance[],
    seconds: number,
  ): ReadonlyMap<string, ReadonlyMap<string, number>>;

  /** Reclassify a retained observation when only its permission changes. */
  classify(
    basis: IAutoMovieSceneCollision.IFinding["basis"],
    depth: number,
    margin: number,
    allowance: number | null,
  ): IAutoMovieSceneCollision.IFinding["status"];
}
