import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionContactFreedom } from "./IAutoMovieMotionContactFreedom";

/**
 * A palm on a ball: the hand spins freely about the palm's normal, which
 * stays aimed through the ball's centre, since a ball looks the same from
 * every turn. With {@link round}, the contact may also roll round the ball
 * within the band the palm covers, the normal following it through the
 * centre.
 *
 * Use it for a ball pushed, pressed, held or dribbled. For a flat face,
 * use {@link IAutoMovieMotionContactFreedomSlab}; for a bar, {@link IAutoMovieMotionContactFreedomCylinder}.
 */
export interface IAutoMovieMotionContactFreedomSphere {
  /** The variant's tag. */
  type: "sphere";

  /** The palm's outward normal at the contact, pointing into the ball. */
  normal: IAutoMovieVector3;

  /**
   * The ball the contact may roll round. Absent, the contact stays on the
   * site and only the spin about the normal is free.
   */
  round?: IAutoMovieMotionContactFreedom.IRound;
}
