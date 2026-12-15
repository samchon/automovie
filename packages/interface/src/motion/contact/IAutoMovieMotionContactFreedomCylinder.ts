import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionContactFreedom } from "./IAutoMovieMotionContactFreedom";

/**
 * A power grip round a bar: the hand rolls freely about the bar's axis,
 * since a round section wrapped by the fingers is gripped alike at any roll
 * (a rail, a handlebar, a pole, a pinch's opposition line). With
 * {@link slide}, the contact may also move along the bar between its usable
 * ends.
 *
 * Use it for a round handle held in the full fist. For fingers hooked over
 * a bar with no thumb round it, use {@link IAutoMovieMotionContactFreedomHook}; for a wheel's rim that
 * the hand may go round, {@link IAutoMovieMotionContactFreedomRing}.
 */
export interface IAutoMovieMotionContactFreedomCylinder {
  /** The variant's tag. */
  type: "cylinder";

  /**
   * The bar's axis exactly as the closed grip holds it, not snapped to the
   * grip socket's forward. The contact lies on it.
   */
  axis: IAutoMovieVector3;

  /**
   * How far the contact may slide along the axis from its site. Absent,
   * the hand keeps its place on the bar.
   */
  slide?: IAutoMovieMotionContactFreedom.ISlide;
}
