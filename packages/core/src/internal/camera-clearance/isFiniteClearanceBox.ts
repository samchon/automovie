import type { IAutoMovieEvaluateCameraClearanceBox } from "@automovie/interface";

import { isFiniteClearancePoint } from "./isFiniteClearancePoint";

/** Whether both corners of a camera-clearance box are representable. */
export function isFiniteClearanceBox(
  box: IAutoMovieEvaluateCameraClearanceBox,
): boolean {
  return isFiniteClearancePoint(box.min) && isFiniteClearancePoint(box.max);
}
