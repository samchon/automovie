import type { IAutoMovieResolvedPose } from "@automovie/interface";

import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { IFrameScene } from "../frame-reading/IFrameScene";

/**
 * The bodies at one pose, swept once for every statement that is read there.
 *
 * The columns are the unknowns: a root as three shifts in metres and three turns in
 * degrees, then its coordinates in their units.
 */
export interface IMeasuringScene {
  /** The pose. */
  readonly pose: IAutoMovieResolvedPose;

  /** What frames are placed from. */
  readonly placing: IFrameScene;

  /**
   * How each link that a frame reads moves with each freedom of its body, by the number of
   * the body and then of the link.
   */
  readonly moves: ReadonlyMap<number, ReadonlyMap<number, Float64Array>>;

  /** The unknowns of each body that has some. */
  readonly columns: readonly IMeasuringScene.IColumns[];

  /** Number of columns. */
  readonly width: number;

  /** Poses at other moments, by the number of the moment. They have no columns. */
  readonly kept: ReadonlyMap<number, IMeasuringScene>;

  /** The solids that keep a distance, or `null`. */
  readonly solids: AutoMovieKinematicsStatementMeasuring.ISolids | null;
}

export namespace IMeasuringScene {
  /** Unknowns of one body. */
  export interface IColumns {
    /** Number of the body. */
    readonly body: number;

    /** First column. */
    readonly first: number;

    /** Number of each freedom in its body: the root is 0 to 5, then come the coordinates. */
    readonly freedoms: Int32Array;
  }
}
