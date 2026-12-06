import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGestureStroke,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanTrunkSurface } from "../trunk-pose/IHumanTrunkSurface";
import { prepareHumanTrunkRegion } from "../trunk-pose/prepareHumanTrunkRegion";
import type { IGestureStrokeInput } from "./IGestureStrokeInput";
import { readGestureTouchPadding } from "./readGestureTouchPadding";
import { prepareOscillation } from "./gesture-signal/prepareOscillation";
import { prepareRise as gestureSignalPrepareRise } from "./gesture-signal/prepareRise";
import { prepareRotation } from "../hand-placement/human-hand/prepareRotation";
import type { TouchKind } from "./gesture-touch/TouchKind";
import { TOUCH_OUT } from "./gesture-touch/TOUCH_OUT";
import { regionOf } from "./gesture-touch/regionOf";

/**
 * A self-touch goal: the fingertip on a face region, palm toward the face,
 * fingers up.
 *
 * @param kind The self-touch gesture.
 * @param body The body whose profile defines the fingertip.
 * @param side The hand.
 * @param cycles Stroke cycles.
 * @returns For the instant's inputs and the stroke share in [0, 1], the goal.
 */
export function prepareGestureTouch(
  kind: TouchKind,
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  cycles: number,
): (
  input: IGestureStrokeInput,
  u: number,
) => IAutoMovieMotionHumanGestureStroke.IHand {
  // The fingertip's landmark-to-skin padding, metres.
  const pad: number = readGestureTouchPadding(body, side);
  const rubbing: ReturnType<typeof prepareOscillation> =
    prepareOscillation(cycles);
  const rising: ReturnType<typeof gestureSignalPrepareRise> =
    gestureSignalPrepareRise();
  const rotation: ReturnType<typeof prepareRotation> =
    prepareRotation(side);
  return (
    input: IGestureStrokeInput,
    u: number,
  ): IAutoMovieMotionHumanGestureStroke.IHand => {
    const region: AutoMovieHumanoidRegion = regionOf(
      kind,
      side,
      input.region,
    );
    const surface: IHumanTrunkSurface = prepareHumanTrunkRegion({
      body,
      region,
    })(input.base);
    const up: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(
        { x: 0, y: 1, z: 0 },
        AutoMovieEngineVector3.scale(surface.normal, surface.normal.y),
      ),
    );
    const slide: number =
      kind === "pushGlasses"
        ? 0.012 * rising(u)
        : kind === "scratchHead"
          ? 0.015 * rubbing(u)
          : 0;
    return {
      surface: "indexTip",
      shape: "flat",
      point: AutoMovieEngineVector3.addScaled(
        AutoMovieEngineVector3.addScaled(surface.point, surface.normal, pad),
        up,
        slide,
      ),
      rotation: rotation({
        fingers: up,
        palm: AutoMovieEngineVector3.scale(surface.normal, -1),
      }),
      out: TOUCH_OUT,
    };
  };
}
