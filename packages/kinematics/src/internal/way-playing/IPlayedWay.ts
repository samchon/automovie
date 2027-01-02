import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { IWay } from "./IWay";
import type { IWayJoint } from "./IWayJoint";

/** A declared way over its time. */
export interface IPlayedWay {
  /** The way. */
  readonly way: IWay;

  /** Its seconds. */
  readonly interval: IAutoMovieMotionInterval;

  /** The same joints that determined its timing, over its seconds. */
  readonly joints?: readonly IWayJoint[];

  /** Place over seconds, in the frame in which the way is stated. */
  readonly place: IAutoMovieStagedCurve;

  /** Attitude over seconds, or `null` when the way asks for none. */
  readonly attitude: IAutoMovieStagedCurve | null;

  /** A root carried by this path, laid from its local base before any correction. */
  readonly carried?: Pick<IPlayedWay, "place" | "attitude">;

  /** Seconds at which its shape or its pace bends, with both ends, rising. */
  readonly bends: Float64Array;

  /** Seconds at which the way passes sharp corners or pace-acceleration knees between both ends, rising. */
  readonly passes?: Float64Array;

  /**
   * Metres per second by which it arrives slower than stated, because its time leaves no
   * room for more. 0 when it does not.
   */
  readonly slower: number;
}
