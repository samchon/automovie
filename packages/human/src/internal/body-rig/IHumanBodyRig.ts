import type {
  AutoMovieSkinJoint,
  IAutoMovieHelperBone,
  IAutoMovieHelperDriver,
} from "@automovie/interface";

import type { HumanBodySegmentName } from "./HumanBodySegmentName";
import type { IHumanBodyHelperLaw } from "./IHumanBodyHelperLaw";
import type { IHumanBodySegment } from "./IHumanBodySegment";
import type { IHumanBodyWeightLaw } from "./IHumanBodyWeightLaw";

/** A Human's body helpers, their pose-space drivers and their skin's share. */
export interface IHumanBodyRig {
  /** The segment assignments used to place helpers on this body. */
  readonly helperLaws: readonly IHumanBodyHelperLaw[];

  /** The families that actually redistribute skin weight on this body. */
  readonly weightLaws: readonly IHumanBodyWeightLaw[];

  /** The helpers, parents before children, both sides. */
  helpers: IAutoMovieHelperBone[];

  /** The pose-space drivers, both sides. */
  drivers: IAutoMovieHelperDriver[];

  /** Each side's segments. */
  segments: Record<"left" | "right", Record<HumanBodySegmentName, IHumanBodySegment>>;

  /**
   * Share a point's weights on the families' bones among their members, in
   * place: the other joints keep theirs.
   *
   * @param point The point at rest, metres.
   * @param weights The point's weights by joint, changed in place.
   */
  share(
    point: readonly [number, number, number],
    weights: Map<AutoMovieSkinJoint, number>,
  ): void;

  /**
   * Bind all family weight laws directly to numeric palette slot indices so
   * `shareHumanBodySkinWeights` runs in flat typed arrays without per-vertex
   * `Map` lookups or tuple allocations.
   */
  prepareSlotShare?(
    palette: readonly AutoMovieSkinJoint[],
    paletteIndex: ReadonlyMap<AutoMovieSkinJoint, number>,
  ): (
    x: number,
    y: number,
    z: number,
    accumulated: Float64Array,
    used: Int32Array,
    usedMark: Uint8Array,
    usedCount: number,
  ) => number;
}
