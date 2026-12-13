import { AutoMovieEnginePhysics, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanHandTip } from "../../collider-placement/prepareHumanHandTip";

/**
 * A hand surface's frame relative to the wrist joint under a shape, in the
 * hand's rest frame.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter surface: The surface.
 * Parameter form: The hand shape, including a flat palm bearing on its heel.
 * Returns: The reader of the frame, its point measured from the wrist joint, at
 * the extra flexion of the fingers over the shape, degrees, as a kind of touch
 * curls them; it matters only for a digit's tip or pad.
 */
export function prepareOffset(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  surface: IAutoMovieMotionHumanHand.Surface,
  form: IAutoMovieMotionHumanHand.Shape = "relaxed",
): (curl?: number) => IAutoMovieMotionHumanHand.IFrame {
  const { sockets, regions }: IAutoMovieMotionHumanBody["surfaces"] =
    body.surfaces;
  const left: boolean = side === "left";
  const palm: IAutoMovieHumanoidSurfaces.IFrame = left
    ? sockets.palmLeft
    : sockets.palmRight;
  switch (surface) {
    case "wrist":
      return (): IAutoMovieMotionHumanHand.IFrame => ({
        point: { x: 0, y: 0, z: 0 },
        normal: palm.normal,
        forward: palm.forward!,
      });
    case "palm":
    case "grip":
    case "fist": {
      const frame: IAutoMovieHumanoidSurfaces.IFrame =
        surface === "palm"
          ? palm
          : surface === "grip"
            ? left
              ? sockets.gripLeft
              : sockets.gripRight
            : left
              ? sockets.fistLeft
              : sockets.fistRight;
      const point: IAutoMovieVector3 = surface === "palm" && form === "flat"
        ? flatPalm(body, palm)
        : frame.point;
      return (): IAutoMovieMotionHumanHand.IFrame => ({
        point,
        normal: frame.normal,
        forward: frame.forward!,
      });
    }
    case "handBack": {
      const frame: IAutoMovieHumanoidSurfaces.IFrame = left
        ? regions.handBackLeft
        : regions.handBackRight;
      return (): IAutoMovieMotionHumanHand.IFrame => ({
        point: frame.point,
        normal: frame.normal,
        forward: palm.forward!,
      });
    }
    case "thumbTip":
    case "thumbPad":
    case "indexTip":
    case "indexPad":
    case "middleTip":
    case "middlePad":
    case "ringTip":
    case "ringPad":
    case "littleTip":
    case "littlePad": {
      const tip: ReturnType<typeof prepareHumanHandTip> = prepareHumanHandTip(
        body,
        side,
        form,
        surface,
      );
      return (curl: number = 0): IAutoMovieMotionHumanHand.IFrame =>
        tip(curl);
    }
  }
}

/** Project only a flat palm onto its support plane, keeping the grip socket anatomical. */
function flatPalm(
  body: IAutoMovieMotionHumanBody,
  palm: IAutoMovieHumanoidSurfaces.IFrame,
): IAutoMovieVector3 {
  let depth: number = 0;
  for (const segment of body.colliders.segments) {
    if (segment.bone !== palm.bone) continue;
    for (const shape of segment.shapes) {
      const support: IAutoMovieVector3 =
        AutoMovieEnginePhysics.preparePhysicalShapeSupport(shape)(LOCAL, palm.normal);
      depth = Math.max(depth, AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(support, palm.point),
        palm.normal,
      ));
    }
  }
  return AutoMovieEngineVector3.add(
    palm.point,
    AutoMovieEngineVector3.scale(palm.normal, depth),
  );
}

/** The hand's own frame. */
const LOCAL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
