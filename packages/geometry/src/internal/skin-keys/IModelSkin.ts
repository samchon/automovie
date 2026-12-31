import type {
  IAutoMovieMesh,
  IAutoMovieResolvedBone,
  IAutoMovieSkinSurface,
  IAutoMovieSkinTrack,
} from "@automovie/interface";

import type { IFittedContact } from "../implicit-surface/IFittedContact";
import type { IPosedRig } from "../rig-pose/IPosedRig";
import type { IRigDependency } from "../rig-pose/IRigDependency";
import type { IPreparedSkin } from "./IPreparedSkin";
import type { ISolvedSkin } from "./ISolvedSkin";

/** One skin of a model whose rest surface changes with the pose. */
export interface IModelSkin {
  /** Id of its part. */
  readonly part: string;

  /** Source before the scale targets, for retaining an unchanged skin on an edit. */
  readonly source?: IAutoMovieMesh;

  /** Smooth seam representatives shared by the reach and lighting. */
  readonly smooth?: Int32Array;

  /** What it is solved by, for an edited shape to take over. Absent for a dressed skin. */
  readonly prepared?: IPreparedSkin;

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

  /**
   * Every frame and value of a posed rig that its surface reads, by the numbers of the rig that the
   * skins were prepared for.
   *
   * Two poses with the same bits there have the same surface bit for bit, solved, lit and rounded,
   * as long as no weights are handed in. It covers every link that the skin names, also with no
   * weight, all links above a joint of the skin, whose turns choose the side of its blend, and
   * what the weights of the targets read. Links can be listed that change nothing.
   *
   * A dressed skin includes the wearer's dependencies and the links carrying the obstacles,
   * cloth and solids, including the initial positions left by a failed update.
   * Absent where the dependencies are unknown. For a rig that follows another one,
   * `prepareRigFollowingDemand` finds what moves these frames.
   */
  readonly depends?: IRigDependency;

  /**
   * Read how far each thing that can set in or end has come in a pose, without solving a surface.
   *
   * The numbers keep their order and count from pose to pose: the gain of each fold, 0 below its
   * onset and at most 1; how far the fields of each contact pair reach into each other, metres,
   * 0 where they lie apart; and the weight of each target that the pose drives by a declared
   * driver. A dressed skin gives those of its wearer, and none for what the fit of the cloth does.
   * The caller owns the array. Absent for a skin without any.
   */
  readonly signals?: (posed: IPosedRig) => Float64Array;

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
  readonly draw: (
    posed: IPosedRig,
    weights?: readonly number[],
    bones?: readonly IAutoMovieResolvedBone[],
  ) => ISolvedSkin;

  /** Light the surface that was solved for a pose, and round it for a key. */
  readonly shade: (
    posed: IPosedRig,
    solved: ISolvedSkin,
    bones?: readonly IAutoMovieResolvedBone[],
  ) => IAutoMovieSkinSurface;
}
