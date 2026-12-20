import type {
  IAutoMovieConstraintError,
  IAutoMovieMark,
  IAutoMoviePhysicalFrame,
  IAutoMoviePhysicalSimulationInput,
  IAutoMoviePlacedContact,
  IAutoMoviePlacedContinuity,
  IAutoMovieResult,
  IAutoMovieSceneCollision,
  IAutoMovieSweptCapsuleCollision,
} from "..";

import type { IAutoMovieCompilerReader } from "./IAutoMovieCompilerReader";

/** Physical evidence from already placed geometry, independent of a film edit. */
export interface IAutoMovieCompilerInspection {
  /** Measure a declared grip or support against the observed frame. */
  contact(request: IAutoMoviePlacedContact.IProps): IAutoMoviePlacedContact.IResult;

  /** Compare successive transforms, steps or custody observations. */
  continuity(request: IAutoMoviePlacedContinuity.IProps): IAutoMoviePlacedContinuity.IResult;

  /** Examine the full interval of a pair of capsules with affine endpoint motion. */
  sweep(request: IAutoMovieSweptCapsuleCollision.IProps): IAutoMovieSweptCapsuleCollision.IResult;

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

  /** Prepare joint and bone marks once, then read the displayed physical frame. */
  skeleton(
    bodies: readonly Pick<IAutoMoviePhysicalSimulationInput.IBody, "id" | "profile">[],
  ): IAutoMovieResult<
    IAutoMovieCompilerReader<
      IAutoMoviePhysicalFrame,
      IAutoMovieResult<readonly IAutoMovieMark[], IAutoMovieConstraintError, null>
    >,
    IAutoMovieConstraintError,
    null
  >;
}
