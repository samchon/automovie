import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";

import type { IDriveModel } from "../human-drive/IDriveModel";

/** The handle's tangential travel per radian about its native joint. */
export function hingeArm(
  joints: IDriveModel["joints"], site: IDriveModel["affordances"][number],
): { articulation: string; radius: number; pull: number } | undefined {
  // A handle may ride a latch or slider on a swinging assembly. The first
  // angular hinge or crank up the kinematic chain owns a swing.
  let carrier = joints.find((joint) => joint.id === site.rides);
  while (carrier && carrier.kind !== "hinge" && carrier.kind !== "crank") {
    const parent = carrier.parent;
    carrier = joints.find((joint) => joint.id === parent);
  }
  if (!carrier) return;
  const frames = new Map<string, Frame>();
  for (const joint of joints) {
    const rest = {
      position: joint.rest.translation,
      rotation: joint.rest.rotation,
    };
    const parent = joint.parent === null ? undefined : frames.get(joint.parent);
    if (joint.parent !== null && !parent) return;
    const frame = parent ? Rigid.prepareCompose(parent)(rest) : rest;
    frames.set(joint.id, frame);
    if (joint.id !== carrier.id) continue;
    const [axis] = joint.axes;
    if (joint.axes.length !== 1 || axis?.unit !== "deg") return;
    const direction = Q.rotateVector(frame.rotation, axis.direction);
    const tangent = V.cross(
      direction,
      V.subtract(site.frame.translation, frame.position),
    );
    const normal = Q.rotateVector(site.frame.rotation, { x: 0, y: 1, z: 0 });
    return {
      articulation: joint.id,
      radius: V.length(tangent),
      pull: Math.sign(V.dot(normal, tangent)),
    };
  }
}
