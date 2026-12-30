import type {
  IAutoMovieMesh,
  IAutoMovieResolvedBone,
  IAutoMovieSkinSurface,
  IAutoMovieSkinTrack,
} from "@automovie/interface";

import type { IFittedContact } from "../implicit-surface/IFittedContact";
import type { IPosedRig } from "../rig-pose/IPosedRig";
import type { ISolvedSkin } from "./ISolvedSkin";

/** One skin of a model whose rest surface changes with the pose. */
export interface IModelSkin {
  /** Id of its part. */
  readonly part: string;

  /** Source before the scale targets, for retaining an unchanged skin on an edit. */
  readonly source?: IAutoMovieMesh;

  /** Smooth seam representatives shared by the reach and lighting. */
  readonly smooth?: Int32Array;

  /** The mesh that is solved, with the targets that scale it. */
  readonly mesh: IAutoMovieMesh;

  /** The links of the rig at rest. */
  readonly rest: readonly IAutoMovieResolvedBone[];

  /** Vertices that the correctives can move or shade, increasing. */
  readonly reach: Int32Array;

  /** The contact with the shape it was fitted to, or `null` without one. An edited shape carries it over. */
  readonly fitted: IFittedContact | null;

  /** Numbers of the coordinates that its surface reads beside its folds, such as by the weights of its targets. */
  readonly reads: readonly number[];

  /** The resolved target weights shared by the skin and the clothing that rests on it. */
  readonly weigh?: (posed: IPosedRig) => readonly number[];

  /** Share a track of its surfaces out to its parts. Absent for a skin that is one part. */
  readonly split?: (
    track: IAutoMovieSkinTrack,
  ) => readonly IAutoMovieSkinTrack[];

  /**
   * Solve the surface of a pose. It is not lit yet.
   *
   * @param weights The weights of all targets of the mesh as they are drawn. Without them the pose gives them.
   */
  readonly solve: (
    posed: IPosedRig,
    weights?: readonly number[],
    bones?: readonly IAutoMovieResolvedBone[],
  ) => ISolvedSkin;

  /** Solve and light the surface of a pose that is drawn at once. */
  readonly draw: (posed: IPosedRig, weights?: readonly number[]) => ISolvedSkin;

  /** Light the surface that was solved for a pose, and round it for a key. */
  readonly shade: (
    posed: IPosedRig,
    solved: ISolvedSkin,
    bones?: readonly IAutoMovieResolvedBone[],
  ) => IAutoMovieSkinSurface;
}
