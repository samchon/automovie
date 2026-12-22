import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionTargetShadow as Shadow,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";

const UP: Vector = { x: 0, y: 1, z: 0 };
const FORWARD: Vector = { x: 0, y: 0, z: 1 };
const LINES = { low: "hips", middle: "chest", high: "head" } as const;

/**
 * The surface of a virtual opponent of the performer's own measure: ahead at the
 * declared distance, at the height of the performer's own pelvis, chest or head,
 * its normal towards the performer.
 */
export function shadowFrame(
  shadow: Shadow,
  placement: { readonly up: number; readonly out: number },
  actor: Reader.ISubject,
  rig: IRig | undefined,
): Frame | null {
  const heading: Vector = Q.rotateVector(actor.root.rotation, FORWARD);
  const level: number = Math.hypot(heading.x, heading.z);
  const line = actor.bones?.[Index[LINES[shadow.line ?? "middle"]]];
  if (level <= 0 || !line) return null;
  let range: number | undefined = shadow.range;
  if (range === undefined) {
    const joint = (name: keyof typeof Index): Vector | undefined => actor.bones?.[Index[name]]?.worldPosition;
    const shoulder = joint("rightUpperArm"), elbow = joint("rightLowerArm"), wrist = joint("rightHand");
    const palm = rig?.sites.get("palmRight");
    if (!shoulder || !elbow || !wrist) return null;
    range = V.distance(shoulder, elbow) + V.distance(elbow, wrist) +
      (rig?.measures?.get("hand") ?? (palm ? 2 * V.length(palm.frame.position) : 0));
  }
  const ahead: Vector = { x: heading.x / level, y: 0, z: heading.z / level };
  const normal: Vector = V.scale(ahead, -1);
  const place: Vector = V.addScaled(actor.root.position, ahead, range);
  const height: number = Rigid.preparePoint(actor.root)(line.worldPosition).y;
  return {
    position: V.addScaled({ ...place, y: height + placement.up }, V.cross(UP, normal), placement.out),
    rotation: Rotation.aimPlane(UP, FORWARD, normal, UP, 0),
  };
}
