import type { IAutoMoviePose } from "../pose/IAutoMoviePose";
import type { AutoMovieMotionHumanChannel } from "./AutoMovieMotionHumanChannel";
import type { IAutoMovieMotionHumanActionPlan } from "./IAutoMovieMotionHumanActionPlan";
import type { IAutoMovieMotionHumanFollow } from "./IAutoMovieMotionHumanFollow";
import type { IAutoMovieMotionHumanPerformerReader } from "./IAutoMovieMotionHumanPerformerReader";
import type { IAutoMovieMotionHumanPosture } from "./IAutoMovieMotionHumanPosture";
import type { IAutoMovieMotionHumanPreparedTrackBase } from "./IAutoMovieMotionHumanPreparedTrackBase";
import type { IAutoMovieMotionWeaponContact } from "./IAutoMovieMotionWeaponContact";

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
  legsStill?: { start: number; end: number };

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
  read: (t: number) => IAutoMovieMotionHumanPosture;

  /**
   * The action seconds over which its posture is one and the same; none when
   * absent.
   */
  still?: { start: number; end: number };

  /**
   * Write joints already in their displayed frame over the pose displayed, last
   * of all; none when absent.
   *
   * @param seconds The action second.
   * @param pose The pose displayed.
   * @returns The pose, or none where it writes nothing.
   */
  placed?: (seconds: number, pose: IAutoMoviePose) => IAutoMoviePose | undefined;

  /**
   * The posture's reader under the contacts that stopped the action's weapons,
   * for an action that shows its own dwell and recoil; a stopped limb holds its
   * contact when absent.
   *
   * @param contacts The contacts so far, in time order.
   * @returns The reader that takes `read`'s place.
   */
  stop?: (
    contacts: readonly IAutoMovieMotionWeaponContact[],
  ) => IAutoMovieMotionHumanPreparedPosture["read"];

  /**
   * Verify the action's contacts with other performers on what is displayed,
   * once every action is prepared.
   *
   * @param bones The displayed bone reader on the film clock.
   * @param interval The film seconds the placed action plays, both included.
   */
  verifyDisplayed?: (
    bones: IAutoMovieMotionHumanPerformerReader["bones"],
    interval: IAutoMovieMotionHumanActionPlan.IDisplayedInterval,
  ) => void;
}
