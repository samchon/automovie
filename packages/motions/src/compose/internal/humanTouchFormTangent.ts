import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanTouchForm,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFramePoint } from "../../posture/internal/humanFramePoint";

/*
 * The unit tangent of a region: its upward direction across the normal, or,
 * for `across` or a region facing up or down, the direction from the acting
 * hand's side toward the body's other side (the performer's left for the
 * right hand, their right for the left hand) or the heading, turned across
 * it. A left-hand stroke is so the right-hand one's mirror.
 * Parameter normal: The region's normal.
 * Parameter yaw: The performer's heading, degrees.
 * Parameter tangent: Which tangent.
 * Parameter side: The acting hand.
 * Returns: The unit vector.
 */
export function humanTouchFormTangent(
  normal: IAutoMovieVector3,
  yaw: number,
  tangent: IAutoMovieMotionHumanTouchForm.Tangent,
  side: AutoMovieHumanSide,
): IAutoMovieVector3 {
  const n: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(normal);
  function across(v: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineVector3.subtract(
      v,
      AutoMovieEngineVector3.scale(n, AutoMovieEngineVector3.dot(v, n)),
    );
  }
  const frame: IAutoMovieMotionHumanFrame = {
    origin: { x: 0, y: 0, z: 0 },
    yaw,
  };
  const candidates: IAutoMovieVector3[] =
    tangent === "up"
      ? [{ x: 0, y: 1, z: 0 }, humanFramePoint(frame, { x: 0, y: 0, z: 1 })]
      : [
          humanFramePoint(frame, {
            x: side === "right" ? 1 : -1,
            y: 0,
            z: 0,
          }),
          humanFramePoint(frame, { x: 0, y: 0, z: 1 }),
        ];
  // The two candidates are perpendicular, so when the first lies within
  // 0.3 of the normal the second lies almost fully across it.
  const first: IAutoMovieVector3 = across(candidates[0]!);
  return AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.length(first) > 0.3
      ? first
      : across(candidates[1]!),
  );
}
