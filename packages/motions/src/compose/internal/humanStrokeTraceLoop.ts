import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanRepeatTrace,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanTracePathLayout } from "../../internal/trace-timing/humanTracePathLayout";

/*
 * A trace stroke's path in its frame, closed: its first point repeated at its
 * end unless the path already returns there (a circle does).
 */
export function humanStrokeTraceLoop(
  context: IAutoMovieMotionHumanActionContext,
  stroke: IAutoMovieMotionHumanRepeatTrace,
): IAutoMovieVector3[] {
  const laid: IAutoMovieVector3[] = humanTracePathLayout(
    context,
    stroke.path,
    stroke.frame,
  );
  return AutoMovieEngineVector3.distance(laid.at(-1)!, laid[0]!) === 0
    ? laid
    : [...laid, { ...laid[0]! }];
}
