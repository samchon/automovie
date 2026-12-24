import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";

/** Alternative seats about the socket's own normal, after opposing the two faces. */
export function wearSeatTurns(
  opposed: Frame, grip: Frame["position"], shoulder: Frame["position"], round: boolean,
): Frame[] {
  const turn = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const angles = [180];
  if (round) {
    const target = Rigid.prepareLocalPoint(opposed)(shoulder);
    if (Math.hypot(grip.x, grip.z) > 0 && Math.hypot(target.x, target.z) > 0)
      angles.unshift((Math.atan2(target.x, target.z) - Math.atan2(grip.x, grip.z)) / Q.DEG2RAD);
  }
  return angles.map((angle) => ({
    position: opposed.position,
    rotation: Q.multiply(opposed.rotation, turn(angle)),
  }));
}
