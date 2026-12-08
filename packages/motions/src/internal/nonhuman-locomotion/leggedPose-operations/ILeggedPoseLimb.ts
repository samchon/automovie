import type { AutoMovieEngineMotionChain } from "@automovie/engine";
import type {
  IAutoMovieEffector,
  IAutoMovieMotionChain,
  IAutoMovieMotionStride,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { prepareAdvance } from "../leggedArticulation-operations/prepareAdvance";
import type { ILeggedSwingFoldBound } from "../leggedSwingFold-operations/ILeggedSwingFoldBound";

/** One limb, prepared once. */
export interface ILeggedPoseLimb<Link extends string> {
  /** The leg's straight reach from its first joint to its tip's joint, metres. */
  length: number;
  /** The share `SOFTEN` of that reach the body's height cap allows, metres. */
  reach: number;
  /**
   * Whether the chain is free and has three links or more, so its foot is
   * closed exactly: after FABRIK at a key, and by its articulation between.
   */
  exact: boolean;
  /**
   * The rest side the pair above the bent link bends to, in the frame that
   * carries it; none when the leg is fitted into a joint track.
   */
  side: IAutoMovieVector3 | null;
  effector: IAutoMovieEffector<Link>;
  pair: string;
  chain: IAutoMovieMotionChain.ILink[];
  /** Each link's world frame from its parent's, by its rest placement. */
  advances: ReturnType<typeof prepareAdvance>[];
  parent: Link;
  point: IAutoMovieVector3;
  /** The chain's FABRIK reach of the sole's point, by goal. */
  reacher: ReturnType<typeof AutoMovieEngineMotionChain.prepareReach>;
  /** The tip link's world rotation for the sampled foot. */
  orientation: (foot: IAutoMovieMotionStride.IFoot) => IAutoMovieQuaternion;
  fold: ILeggedSwingFoldBound | null;
  /** The sole's position at rest, in the model's frame. */
  sole: IAutoMovieVector3;
  stride: IAutoMovieMotionStride.IPlan;
  /** The stride of each of the limb's stances, in order. */
  strides: number[];
  fetlock: number;
  carpus: number;
}
