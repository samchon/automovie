import type { AutoMovieMotionHumanFidget } from "../../primitives/human/authoring/state/AutoMovieMotionHumanFidget";
import type { ICarriage } from "../carriage/ICarriage";
import type { IPacedSwing } from "../carriage/IPacedSwing";

/** How somebody who stays where they are passes the time. */
export interface IIdle extends Omit<ICarriage, "moments" | "swings"> {
  /**
   * Seconds of the whole, with the ways into and out of the bearing.
   *
   * @exclusiveMinimum 0
   */
  readonly hold: number;

  /**
   * Movements that come and go evenly between `carried` and `carriedEnd`, by number or
   * by rate; none when absent.
   */
  readonly swings?: readonly IPacedSwing[];

  /**
   * What they do now and then, in order, each after its own drawn wait; nothing when
   * absent. The longest waits with all habits fit into `hold`.
   */
  readonly habits?: readonly AutoMovieMotionHumanFidget.IHabit[];

  /**
   * How often the habits come in turn, for a long `hold`; once when absent. The names of a
   * later turn end in its number, as `shiver2` after `shiver`. All turns fit into `hold`.
   *
   * @minimum 1
   * @multipleOf 1
   */
  readonly rounds?: number;
}
