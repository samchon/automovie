import type { IAutoMovieBuiltEnvironment } from "../architecture/IAutoMovieBuiltEnvironment";
import type { IAutoMovieStage } from "../authoring/IAutoMovieStage";
import type { IAutoMovieTransform } from "../geometry/primitive/IAutoMovieTransform";
import type { IAutoMovieCoreShotRuntime } from "../production/shot/IAutoMovieCoreShotRuntime";
import type { IAutoMovieWorldDesign } from "../production/scene/IAutoMovieWorldDesign";
import type { IAutoMovieOpeningClearance } from "./IAutoMovieOpeningClearance";
import type { IAutoMovieSetPieceSupport } from "./IAutoMovieSetPieceSupport";

/**
 * A prepared place's scene placements, compile runtime records and named
 * frames.
 */
export interface IAutoMovieEnvironment {
  /** The stage set and optional merged support space for the shot program. */
  stage: Required<Pick<IAutoMovieStage, "set">> &
    Pick<IAutoMovieStage, "space">;

  /** Runtime records for compiling a shot here, including the prepared world. */
  runtime: IAutoMovieEnvironment.IRuntime;

  /**
   * Named rigid world frames, including item origins, keyed relative to this
   * environment.
   */
  anchors: Readonly<Record<string, IAutoMovieTransform>>;

  /**
   * Resolved built environments available for architectural queries and prop
   * admission.
   */
  builtEnvironments: readonly IAutoMovieBuiltEnvironment[];

  /**
   * How every staged set piece is supported, one finding per piece in stage
   * order. Reported, never refused: a hanging lamp or a flying prop can be
   * intended.
   */
  support: readonly IAutoMovieSetPieceSupport[];

  /**
   * Where each building opening's moving leaf meets a staged set piece, one
   * finding per panel and piece that meet, ordered by building, opening, panel
   * and node. Reported, never refused: a beat may never open the leaf that
   * far.
   */
  clearance: readonly IAutoMovieOpeningClearance[];
}

/** Runtime records of a prepared environment. */
export namespace IAutoMovieEnvironment {
  /** The models, props, object motions and world a shot compiles against. */
  export interface IRuntime
    extends Required<
      Pick<IAutoMovieCoreShotRuntime, "models" | "props" | "objectMotions">
    > {
    /** Production world with queryable terrain, routes and populations. */
    world: IAutoMovieWorldDesign;
  }
}
