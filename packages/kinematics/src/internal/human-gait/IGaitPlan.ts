import type { IGaitContact } from "./IGaitContact";
import type { IGaitEvent } from "./IGaitEvent";
import type { IGaitMotion } from "./IGaitMotion";
import type { IGaitRoot } from "./IGaitRoot";

/**
 * What a gait or transfer law states before any pose is solved.
 *
 * It holds no joint angle and judges no reach, range or balance.
 */
export interface IGaitPlan {
  /** The plan's length. */
  seconds: number;

  /** Every bearing interval, ordered by its start. */
  contacts: readonly IGaitContact[];

  /**
   * The root's reference path, held at its ends outside the plan.
   *
   * A preference of the solve, never a constraint: the pose decides how low the
   * pelvis rides.
   */
  guide: (second: number) => IGaitMotion;

  /** The root's reference at the plan's end, where the next action enters. */
  end: IGaitRoot;

  /** The named instants, ordered by time. */
  events: readonly IGaitEvent[];

  /**
   * The prop whose frame every place and root of the plan is given in. The
   * world frame when absent.
   */
  on?: string;
}
