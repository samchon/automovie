import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrip,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanHandAlignment } from "../hand-kinematics/prepareHumanHandAlignment";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";

/**
 * Bind one hand's grip socket for a round handle whose world frame changes
 * during an action. The handle wraps along local +X and faces along local -Y.
 * The grip meets the centre, or the shoulder's closest point along the finite
 * bar when `slide` is supplied. The returned target retains roll about the
 * bar when the fitted wrist cannot match the requested rotation.
 */
export function gripPrepareCylinder(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  centre: IAutoMovieVector3,
  orientation: IAutoMovieQuaternion,
  slide?: IAutoMovieMotionHumanGrip.ICylinderSlide,
) => IAutoMovieMotionHumanGrip.ICylinderTarget {
  // Bind the fixed socket before reading live transforms, as Godot's
  // BoneAttachment3D does in _check_bind and on_skeleton_update.
  const socket = humanHandPrepareOffset(body, side, "grip")();
  const align = prepareHumanHandAlignment(socket);
  const contact: IAutoMovieVector3 = { ...socket.point };
  return (centre, orientation, slide) => {
    const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      orientation,
      { x: 1, y: 0, z: 0 },
    );
    let target: IAutoMovieVector3 = centre;
    if (slide !== undefined) {
      // Project and clamp to the bar's ends as in Godot Geometry3D's
      // get_closest_point_to_segment, using the bar's unit axis and centre.
      const half: number = slide.length / 2;
      const along: number = Math.max(
        -half,
        Math.min(
          half,
          AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.subtract(slide.shoulder, centre),
            axis,
          ),
        ),
      );
      target = AutoMovieEngineVector3.add(
        centre,
        AutoMovieEngineVector3.scale(axis, along),
      );
    }
    const rotation: IAutoMovieQuaternion = align({
      normal: AutoMovieEngineQuaternion.rotateVector(orientation, {
        x: 0,
        y: -1,
        z: 0,
      }),
      forward: axis,
    });
    return {
      point: AutoMovieEngineVector3.subtract(
        target,
        AutoMovieEngineQuaternion.rotateVector(rotation, contact),
      ),
      rotation,
      contact: { ...contact },
      freedom: {
        type: "cylinder",
        axis: AutoMovieEngineVector3.normalize(
          AutoMovieEngineQuaternion.rotateVector(
            AutoMovieEngineQuaternion.inverse(rotation),
            axis,
          ),
        ),
      },
    };
  };
}
