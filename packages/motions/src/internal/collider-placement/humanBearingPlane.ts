import {
  AutoMovieEnginePhysics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Move a bearing datum out to its rigid part's tangent plane.
 *
 * A skin landmark can sit inside the palm or trunk collider. Keeping its
 * tangential coordinates and outward normal preserves the named station
 * while giving contact and clearance the same support plane.
 */
export function humanBearingPlane(
  body: IAutoMovieMotionHumanBody,
  frame: IAutoMovieHumanoidSurfaces.IFrame,
): IAutoMovieHumanoidSurfaces.IFrame {
  let depth: number = 0;
  for (const segment of body.colliders.segments) {
    if (segment.bone !== frame.bone) continue;
    for (const shape of segment.shapes) {
      const support: IAutoMovieVector3 =
        AutoMovieEnginePhysics.preparePhysicalShapeSupport(shape)(
          { position: segment.offset, rotation: segment.rotation },
          frame.normal,
        );
      depth = Math.max(depth, AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(support, frame.point),
        frame.normal,
      ));
    }
  }
  return depth === 0
    ? frame
    : {
        ...frame,
        point: AutoMovieEngineVector3.addScaled(
          frame.point,
          frame.normal,
          depth,
        ),
      };
}
