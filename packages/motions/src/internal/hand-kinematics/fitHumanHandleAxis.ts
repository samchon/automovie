import {
  AutoMovieCoreKinematics,
  AutoMovieCoreMath,
  AutoMovieCorePhysics,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Locate the rod centre once in the wrist frame. The stock knuckle ray
 * fixes the middle of the grip. A long rod can hit the curved palm beside
 * that ray, so move its axis out to the last touching convex shape.
 */
export function fitHumanHandleAxis(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  socket: IAutoMovieMotionHumanHand.IFrame,
  radius: number,
  length?: number,
): IAutoMovieVector3 {
  const nominal: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
    socket.point,
    socket.normal,
    radius - AutoMovieCoreKinematics.HUMANOID_GRIP_RADIUS,
  );
  if (length === undefined) return nominal;
  // Use the same tangential forward direction as hand alignment.
  const tangent: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
    socket.forward,
    socket.normal,
    -AutoMovieCoreVector3.dot(socket.normal, socket.forward),
  );
  if (AutoMovieCoreVector3.length(tangent) === 0) return nominal;
  const half: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
    AutoMovieCoreVector3.normalize(tangent),
    length / 2,
  );
  const bone: string = side === "left" ? "leftHand" : "rightHand";
  let shift: number = 0;
  for (const segment of body.colliders.segments) {
    if (segment.bone !== bone) continue;
    const pose: IAutoMovieRigidTransform = {
      position: segment.offset,
      rotation: segment.rotation,
    };
    for (const shape of segment.shapes) {
      const distance: AutoMovieCorePhysics.SegmentDistance =
        AutoMovieCorePhysics.preparePhysicalShapeSegmentDistance(shape)(pose);
      function gap(offset: number): number {
        const centre: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
          nominal,
          socket.normal,
          offset,
        );
        return distance(
          AutoMovieCoreVector3.subtract(centre, half),
          AutoMovieCoreVector3.add(centre, half),
        ) - radius;
      }
      if (gap(shift) >= 0) continue;
      const support: IAutoMovieVector3 =
        AutoMovieCorePhysics.preparePhysicalShapeSupport(shape)(
          pose,
          socket.normal,
        );
      // One radius beyond tangency to the support plane brackets the exit
      // even if rounding places the tangent endpoint inside the shape.
      const clear: number = AutoMovieCoreVector3.dot(
        AutoMovieCoreVector3.subtract(support, nominal), socket.normal,
      ) + 2 * radius;
      shift =
        AutoMovieCoreMath.bracketedRoot(gap, shift, clear, Number.EPSILON);
    }
  }
  return shift === 0
    ? nominal
    : AutoMovieCoreVector3.addScaled(nominal, socket.normal, shift);
}
