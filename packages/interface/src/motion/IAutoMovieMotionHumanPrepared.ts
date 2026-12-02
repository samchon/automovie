import type { IAutoMovieHumanoidSurfaces } from "../pose/IAutoMovieHumanoidSurfaces";
import type { AutoMovieMotionHumanActionKey } from "./AutoMovieMotionHumanActionKey";
import type { AutoMovieMotionHumanChannelClaim } from "./AutoMovieMotionHumanChannelClaim";
import type { IAutoMovieMotionHumanActionPlan } from "./IAutoMovieMotionHumanActionPlan";
import type { IAutoMovieMotionHumanBalance } from "./IAutoMovieMotionHumanBalance";
import type { IAutoMovieMotionHumanPreparedCuts } from "./IAutoMovieMotionHumanPreparedCuts";
import type { IAutoMovieMotionHumanPreparedPart } from "./IAutoMovieMotionHumanPreparedPart";
import type { IAutoMovieMotionHumanThrowObjectLaunch } from "./IAutoMovieMotionHumanThrowObjectLaunch";

/**
 * A prepared motion: what an action template returns. It is data, and the
 * functions of time a motion that is no curve of keys reads, so no reader can
 * plan or search again; `AutoMovieMotionHumanEvaluator.sample` reads it at any
 * second.
 */
export interface IAutoMovieMotionHumanPrepared
  extends IAutoMovieMotionHumanPreparedPart {
  /** The motion's length, seconds. */
  end: number;

  /** The decisive instant's event name; none when absent. */
  decisive?: string;

  /** The family a cut row names it by; the playing's name when absent. */
  family?: AutoMovieMotionHumanActionKey;

  /** The cuts it may be cut into, by the next act's name or family. */
  interrupts: IAutoMovieMotionHumanPreparedCuts;

  /** The cuts it accepts, by the act it follows; the source's when absent. */
  accepts?: IAutoMovieMotionHumanPreparedCuts;

  /** Whether it may be played over another act; false when absent. */
  overlay?: boolean;

  /** Whether the physical policy may move it; false when absent. */
  physical?: boolean;

  /**
   * The action-local interval where the physical policy applies. Absent uses
   * the whole motion when physical, and null disables the policy.
   */
  physicalWindow?: IAutoMovieMotionHumanActionPlan.IPhysicalWindow | null;

  /** The balance it keeps by default; none when absent. */
  balance?: IAutoMovieMotionHumanBalance;

  /** The action-local balance window, or null when balance is disabled. */
  balanceWindow?: IAutoMovieMotionHumanBalance.Window;

  /** Channels an overlay may take, and when; none when absent. */
  yields?: readonly AutoMovieMotionHumanChannelClaim[];

  /**
   * The release a throw makes: where, when and how fast the object leaves the
   * hand, so a catcher can meet its path; none when the motion throws nothing.
   */
  launch?: IAutoMovieMotionHumanThrowObjectLaunch.ILaunch;

  /**
   * Where within its target region a strike is aimed, as an offset from the
   * region's own point on the region's tangent plane, when this repeat of the
   * strike varies; the region's own point when absent.
   */
  aimed?: IAutoMovieHumanoidSurfaces.ITangent;

  /**
   * What the motion offers a reader that knows its family, discriminated by the
   * family: a kick's geometry, a catch's object path, a used tool's work; none
   * when it offers nothing.
   */
  offers?: IAutoMovieMotionHumanActionPlan.IOffer;
}
