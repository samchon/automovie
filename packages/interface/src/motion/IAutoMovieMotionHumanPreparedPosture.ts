import type { AutoMovieMotionHumanChannel } from "./AutoMovieMotionHumanChannel";
import type { IAutoMovieMotionHumanFollow } from "./IAutoMovieMotionHumanFollow";
import type { IAutoMovieMotionHumanPosture } from "./IAutoMovieMotionHumanPosture";
import type { IAutoMovieMotionHumanPreparedTrackBase } from "./IAutoMovieMotionHumanPreparedTrackBase";

/**
 * A body's posture by the action second, for a motion that is a function of
 * time and not a curve of keys. The evaluator writes its root and joints with
 * the body's tracks and closes its limb goals at its goals' track, on the body
 * as the trunk's tracks leave it.
 */
export interface IAutoMovieMotionHumanPreparedPosture
  extends IAutoMovieMotionHumanPreparedTrackBase {
  /** The variant's tag. */
  type: "posture";

  /** Its name, unique in the motion, by which its goals' track names it. */
  name: string;

  /** Its place among the motion's posture tracks, taken as they are ordered. */
  slot: number;

  /**
   * Whether it is read after the trunk's tracks listed before it, as a part
   * over a base is; a base's is read first.
   */
  over: boolean;

  /** The channels it writes. */
  channels: readonly AutoMovieMotionHumanChannel[];

  /**
   * The written channels the motion uses, which a hand carrying a prop gives
   * way to; an arm it only hangs or swings is left out.
   */
  driven: readonly AutoMovieMotionHumanChannel[];

  /**
   * The action seconds over which nothing a leg's fit reads moves; none when
   * absent.
   */
  legsStill?: readonly [number, number];

  /**
   * The channels that follow another performer live, each over its own action
   * seconds; none when absent.
   */
  follows?: readonly IAutoMovieMotionHumanFollow[];

  /**
   * The posture, with its limbs' and digits' goals, at an action second: an
   * index and arithmetic over what its preparation solved, the same in any
   * reading order.
   */
  read: (seconds: number) => IAutoMovieMotionHumanPosture;
}
