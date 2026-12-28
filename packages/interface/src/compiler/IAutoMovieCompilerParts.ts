import type { IAutoMovieError } from "../errors/IAutoMovieError";
import type { IAutoMovieResult } from "../errors/IAutoMovieResult";
import type { IAutoMovieModel } from "../model/IAutoMovieModel";
import type { IAutoMoviePartModel } from "../part-model/IAutoMoviePartModel";
import type { IAutoMoviePartPerformance } from "../part-model/IAutoMoviePartPerformance";
import type { IAutoMoviePartPlay } from "../part-model/IAutoMoviePartPlay";
import type { IAutoMoviePartPoseRequest } from "../part-model/IAutoMoviePartPoseRequest";
import type { IAutoMoviePartReader } from "../part-model/IAutoMoviePartReader";
import type { IAutoMoviePartScene } from "../part-model/IAutoMoviePartScene";
import type { IAutoMoviePartSpace } from "../part-model/IAutoMoviePartSpace";
import type { IAutoMovieStagedMotion } from "../staging/compiled/IAutoMovieStagedMotion";

/**
 * Compiler service managing registered part-model declarations, pose readers,
 * fixed-root and scene playback, opening passages and appearance projections
 * within one session.
 */
export interface IAutoMovieCompilerParts {
  /**
   * Replace the session's `"part-model"` declaration set while keeping unrelated
   * declaration families intact.
   *
   * Returns the resulting session revision on success, or the resulting revision
   * (or `null` when the session cannot be read) alongside findings on partial failure.
   */
  replace(
    models: readonly IAutoMoviePartModel[],
  ): IAutoMovieResult<number, IAutoMovieError, number | null>;

  /**
   * Replace one existing registered `"part-model"` declaration by id.
   *
   * Unknown ids fail without modifying previously accepted declarations.
   */
  update(
    model: IAutoMoviePartModel,
  ): IAutoMovieResult<number, IAutoMovieError, number | null>;

  /**
   * Prepare a pose reader pinned to the current revision for the named `"part-model"`.
   *
   * Returns `null` on failure without leaking live handles.
   */
  prepare(
    id: string,
    request: IAutoMoviePartPoseRequest,
  ): IAutoMovieResult<IAutoMoviePartReader, IAutoMovieError, null>;

  /**
   * Compile and prepare a fixed-root playback handle over registered part models.
   *
   * Returns `null` on failure without leaking live handles.
   */
  stage(
    input: IAutoMoviePartPerformance,
  ): IAutoMovieCompilerParts.PlayResult;

  /**
   * Compile and prepare a scene playback handle over a composed space, fixed or moving
   * bodies, space couplings, timed port attachments and staging groups.
   *
   * Returns `null` on failure without leaking live handles.
   */
  scene(
    input: IAutoMoviePartScene,
  ): IAutoMovieCompilerParts.PlayResult;

  /**
   * Compute remaining passable polygons in wall-plane metres (`+X` across, `+Y` up)
   * for one scoped opening path at the given control state.
   *
   * Outer contours are counterclockwise and holes are clockwise. A valid blocked
   * opening returns an empty list; a missing opening or invalid state fails with `null`.
   */
  passage(
    space: IAutoMoviePartSpace,
    path: readonly string[],
    state: Readonly<Record<string, number>>,
  ): IAutoMovieResult<
    readonly (readonly [number, number])[][],
    IAutoMovieError,
    null
  >;

  /**
   * Produce the resolved display model for the named `"part-model"` honoring declared
   * detail intent and visual replacements.
   *
   * Failure carries a usable partial model when available, or `null` when no appearance
   * can be constructed.
   */
  appearance(
    id: string,
  ): IAutoMovieResult<IAutoMovieModel, IAutoMovieError, IAutoMovieModel | null>;
}
export namespace IAutoMovieCompilerParts {
  /** A prepared performance or the findings that prevented its admission. */
  export type PlayResult =
    | IAutoMovieResult.ISuccess<IAutoMoviePartPlay>
    | IPlayFailure;

  /** A failed stage or scene never supplies a live playback handle. */
  export interface IPlayFailure extends IAutoMovieResult.IFailure<null> {
    /** The motion already compiled for the report. Absent when compilation produced none. */
    readonly motion?: IAutoMovieStagedMotion;
  }
}
