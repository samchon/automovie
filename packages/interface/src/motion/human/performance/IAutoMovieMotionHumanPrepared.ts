import type { IAutoMovieHumanoidSurfaces } from "../../../pose/IAutoMovieHumanoidSurfaces";
import type { AutoMovieMotionHumanActionKey } from "../action/AutoMovieMotionHumanActionKey";
import type { IAutoMovieMotionHumanActionPlan } from "../action/IAutoMovieMotionHumanActionPlan";
import type { IAutoMovieMotionHumanBalance } from "../balance/IAutoMovieMotionHumanBalance";
import type { IAutoMovieMotionHumanThrowObjectLaunch } from "../templates/activity/IAutoMovieMotionHumanThrowObjectLaunch";
import type { IAutoMovieMotionHumanUseTool } from "../templates/interaction/IAutoMovieMotionHumanUseTool";
import type { AutoMovieMotionHumanChannelClaim } from "./AutoMovieMotionHumanChannelClaim";
import type { IAutoMovieMotionHumanPreparedCuts } from "./IAutoMovieMotionHumanPreparedCuts";
import type { IAutoMovieMotionHumanPreparedPart } from "./IAutoMovieMotionHumanPreparedPart";

/**
 * A prepared motion: what an action template returns. It is data, and the
 * functions of time a motion that is no curve of keys reads, so no reader can
 * plan or search again. The compiled film reads it at any second.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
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

  /** The tool's contact and work frame for a tool-use motion. */
  offers?: IAutoMovieMotionHumanUseTool.IOffer;
}
