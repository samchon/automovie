import type {
  IAutoMovieMesh,
  IAutoMovieResolvedBone,
  IAutoMovieSkinSurface,
} from "@automovie/interface";

import type { IFittedContact } from "../implicit-surface/IFittedContact";
import type { IPosedRig } from "../rig-pose/IPosedRig";
import type { ISolvedSkin } from "./ISolvedSkin";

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

  /** The contact with the shape it was fitted to, or `null` without one. An edited shape carries it over. */
  readonly fitted: IFittedContact | null;

  /** Numbers of the coordinates that the weights of its targets read. */
  readonly reads: readonly number[];

  /**
   * Greatest way that a unit of each channel moves a point, metres, by the number of the channel.
   * A target that follows a curve is left out, because its rate jumps at the corners.
   */
  readonly moves: ReadonlyMap<number, number>;

  /**
   * Solve the surface of a pose. It is not lit yet.
   *
   * @param weights The weights of all targets of the mesh as they are drawn. Without them the pose gives them.
   */
  readonly solve: (posed: IPosedRig, weights?: readonly number[]) => ISolvedSkin;

  /** Solve and light the surface of a pose that is drawn at once. */
  readonly draw: (posed: IPosedRig, weights?: readonly number[]) => ISolvedSkin;

  /** Light the surface that was solved for a pose, and round it for a key. */
  readonly shade: (posed: IPosedRig, solved: ISolvedSkin) => IAutoMovieSkinSurface;
}
