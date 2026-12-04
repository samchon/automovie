import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanTouchForm,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";

/*
 * The unit tangent of a region: its upward direction across the normal, or,
 * for `across` or a region facing up or down, the direction from the acting
 * hand's side toward the body's other side (the performer's left for the
 * right hand, their right for the left hand) or the heading, turned across
 * it. A left-hand stroke is so the right-hand one's mirror.
 * Parameter tangent: Which tangent.
 * Parameter side: The acting hand.
 * Returns: The reader of the unit vector from the region's normal and the
 * performer's heading, degrees.
 */
export function prepareHumanTouchFormTangent(
  tangent: IAutoMovieMotionHumanTouchForm.Tangent,
  side: AutoMovieHumanSide,
): (normal: IAutoMovieVector3, yaw: number) => IAutoMovieVector3 {
  const outward: IAutoMovieVector3 = {
    x: side === "right" ? 1 : -1,
    y: 0,
    z: 0,
  };
  const candidate: (frame: IAutoMovieMotionHumanFrame) => IAutoMovieVector3 =
    tangent === "up"
      ? (): IAutoMovieVector3 => ({ x: 0, y: 1, z: 0 })
      : (frame: IAutoMovieMotionHumanFrame): IAutoMovieVector3 =>
          prepareHumanFramePoint(frame)(outward);
  return (normal: IAutoMovieVector3, yaw: number): IAutoMovieVector3 => {
    const n: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(normal);
    const frame: IAutoMovieMotionHumanFrame = {
      origin: { x: 0, y: 0, z: 0 },
      yaw,
    };
    // The two candidates are perpendicular, so when the first lies within
    // 0.3 of the normal the second lies almost fully across it.
    const first: IAutoMovieVector3 = across(candidate(frame), n);
    return AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.length(first) > 0.3
        ? first
        : across(prepareHumanFramePoint(frame)({ x: 0, y: 0, z: 1 }), n),
    );
  };
}

/*
 * A vector's part across a unit normal.
 */
function across(
  v: IAutoMovieVector3,
  n: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.subtract(
    v,
    AutoMovieEngineVector3.scale(n, AutoMovieEngineVector3.dot(v, n)),
  );
}
