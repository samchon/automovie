import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieMotionDeparture,
  IAutoMovieMotionMoved as Moved,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { aimVelocity } from "../projectile-flight/aimVelocity";
import { leverLaunch } from "./leverLaunch";

export function departureVelocity(
  departure: Pick<IAutoMovieMotionDeparture, "speed" | "through">, source: Moved.IBody, frame: Frame, start: number,
): Vector | null {
  const { speed, through } = departure;
  if (speed !== undefined)
    return speed > 0 && !through ? Q.rotateVector(frame.rotation, { x: 0, y: speed, z: 0 }) : null;
  const owner: Moved.IBody & { [leverLaunch]?: { link: string; time: number; radians: number } } = source;
  const launch = owner[leverLaunch];
  let velocity: Vector | undefined;
  if (launch && start === launch.time) {
    const pivot = source.frame("link", launch.link, start);
    const joint = source.entity?.rig.bones.find(
      ({ bone }) => bone === launch.link,
    )?.joint;
    if (!pivot || joint?.type !== "revolute") return null;
    const axis = Q.rotateVector(pivot.rotation, V.normalize(joint.axis));
    velocity =
      V.scale(V.cross(axis, V.subtract(frame.position, pivot.position)), launch.radians);
  } else {
    const rate = source.rate(start);
    if (rate)
      velocity =
        V.add(rate.velocity, V.cross(rate.angularVelocity, V.subtract(frame.position, rate.transform.position)));
  }
  if (!through) return velocity ?? null;
  const elevation = through.elevation ?? (velocity &&
    Math.atan2(velocity.y, Math.hypot(velocity.x, velocity.z)) / Q.DEG2RAD);
  return elevation === undefined
    ? null
    : aimVelocity(frame.position, {
        type: "angle",
        elevation,
        point: through.point,
      });
}
