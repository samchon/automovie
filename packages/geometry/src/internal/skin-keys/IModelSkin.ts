import type {
  IAutoMovieMesh,
  IAutoMovieResolvedBone,
  IAutoMovieSkinSurface,
} from "@automovie/interface";

import type { IPosedRig } from "../rig-pose/IPosedRig";
import type { ISkinSurface } from "./ISkinSurface";

/** One skin of a model whose rest surface changes with the pose. */
export interface IModelSkin {
  /** Id of its part. */
  readonly part: string;

  /** The mesh that is solved, with the targets that scale it. */
  readonly mesh: IAutoMovieMesh;

  /** The links of the rig at rest. */
  readonly rest: readonly IAutoMovieResolvedBone[];

  /** Vertices that the correctives can move or shade, increasing. */
  readonly reach: Int32Array;

  /** Numbers of the coordinates that the weights of its targets read. */
  readonly reads: readonly number[];

  /**
   * Greatest way that a unit of each channel moves a point, metres, by the number of the channel.
   * A target that follows a curve is left out, because its rate jumps at the corners.
   */
  readonly moves: ReadonlyMap<number, number>;

  /** Solve the surface of a pose. It is not shaded yet. */
  readonly solve: (posed: IPosedRig) => ISkinSurface;

  /** Shade the surface that was solved for a pose, so that it can be drawn. */
  readonly shade: (posed: IPosedRig, surface: ISkinSurface) => IAutoMovieSkinSurface;
}
