import type { AutoMovieMotionHumanFidget } from "../../primitives/human/authoring/state/AutoMovieMotionHumanFidget";
import type { ICarriage } from "../carriage/ICarriage";

/** How somebody who stays where they are passes the time. */
export interface IIdle extends Omit<ICarriage, "moments"> {
  /**
   * Seconds of the whole, with the ways into and out of the bearing.
   *
   * @exclusiveMinimum 0
   */
  readonly hold: number;

  /**
   * What they do now and then, in order, each after its own drawn wait; nothing when
   * absent. The longest waits with all habits fit into `hold`.
   */
  readonly habits?: readonly AutoMovieMotionHumanFidget.IHabit[];
}
