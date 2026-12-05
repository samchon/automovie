import type { IAutoMovieMotionHumanGestureStroke } from "@automovie/interface";
import { ANGLES as GESTURE_JOINTS_ANGLES } from "./gesture-joints/ANGLES";

/**
 * Extra finger flexion of a stroke, independent of its world hand goal. Only
 * beckoning adds this curl; all other strokes keep their named shape.
 * Parameter kind: The gesture's closed kind.
 * Parameter cycles: Its repetition count.
 * Returns: For its stroke share in [0, 1] and the fixed effort amplitude
 * multiplier, extra flexion, degrees, before the transport envelope.
 */
export function prepareGestureCurl(
  kind: IAutoMovieMotionHumanGestureStroke.Kind,
  cycles: number,
): (u: number, extent: number) => number {
  if (kind !== "beckon") return (): number => 0;
  const turn: number = 2 * Math.PI * cycles;
  return (u: number, extent: number): number =>
    GESTURE_JOINTS_ANGLES.beckon * extent * (0.5 - 0.5 * Math.cos(turn * u));
}
