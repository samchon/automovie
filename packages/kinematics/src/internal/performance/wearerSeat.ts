import {
  AutoMovieGeometryViolationCollector,
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieMotionMateHip,
  IAutoMovieMotionMateSegment,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { rigSite, type IRig } from "./retainedRigs";

/** Resolve a worn piece once, in the carrying bone's rest frame. */
export function wearerSeat(
  rig: IRig,
  seat: IAutoMovieMotionMateHip | IAutoMovieMotionMateSegment,
): Frame | null {
  const up: Vector = { x: 0, y: 1, z: 0 };
  const front: Vector = { x: 0, y: 0, z: 1 };
  const origin: Frame = {
    position: { x: 0, y: 0, z: 0 },
    rotation: Q.identity(),
  };
  if (seat.type === "hip") {
    // aae68a6b2c^ hangProp. The current solids are already bone-local.
    const hips = (rig.geometry ?? rig.segments)?.segments.find(
      (row) => row.bone === "hips",
    );
    const checks = new AutoMovieGeometryViolationCollector();
    checks.unitQuaternion("rotation", seat.rotation, "carrier");
    if (
      !hips ||
      checks.items.length ||
      !(seat.room >=
      0) ||
      !Number.isFinite(seat.ahead)
    )
      return null;
    const turn: number = seat.ahead * (Math.PI / 180);
    const direction: Vector = {
      x: (seat.side === "left" ? 1 : -1) * Math.cos(turn),
      y: 0,
      z: Math.sin(turn),
    };
    let support: number = -Infinity;
    for (const shape of hips.shapes)
      support =
        Math.max(support, Physics.preparePhysicalShapeSpan(shape)(origin, direction)[1]);
    const mouth: Vector = V.addScaled(
      { ...origin.position, y: seat.height },
      direction,
      support + seat.room,
    );
    const position: Vector = V.subtract(
      mouth,
      Q.rotateVector(seat.rotation, seat.mouth),
    );
    return [position.x, position.y, position.z].every(Number.isFinite)
      ? { position, rotation: seat.rotation }
      : null;
  }
  if (
    seat.parts &&
    Object.values(seat.parts).some((bone) => bone !== seat.bone)
  )
    return null;
  if (
    !rig.resolve ||
    !rig.skeleton ||
    (seat.height !== undefined &&
    !(seat.height > 0 &&
    Number.isFinite(seat.height)))
  )
    return null;
  const bones = rig.resolve({
    skeleton: rig.skeleton.id,
    root: null,
    joints: [],
  });
  const base = rigSite(rig, bones, seat.bone);
  if (!base) return null;
  const point = base.position;
  const local = Rigid.prepareRelative(base);
  if (seat.bone === "head") {
    const top = rig.stature;
    return top !== undefined && top > point.y
      ? local({ ...origin, position: { ...point, y: top / 2 + point.y / 2 } })
      : null;
  }
  if (seat.bone === "chest") {
    const left = rigSite(rig, bones, "leftUpperArm");
    const right = rigSite(rig, bones, "rightUpperArm");
    if (!left || !right || !seat.height) return null;
    const y: number = left.position.y / 2 + right.position.y / 2 -
      seat.height / 2;
    return Number.isFinite(y)
      ? local({ ...origin, position: { ...point, y } })
      : null;
  }
  const next = seat.bone === "leftLowerArm"
    ? "leftHand"
    : seat.bone === "rightLowerArm"
      ? "rightHand"
      : seat.bone === "leftLowerLeg"
        ? "leftFoot"
        : seat.bone === "rightLowerLeg"
          ? "rightFoot"
          : seat.bone === "leftHand"
            ? "leftMiddleProximal"
            : seat.bone === "rightHand"
              ? "rightMiddleProximal"
              : null;
  const tip = next && rigSite(rig, bones, next);
  if (!tip) return null;
  const axis: Vector = V.subtract(point, tip.position);
  const length: number | undefined = seat.bone.endsWith("Hand")
    ? rig.measures?.get("hand")
    : V.length(axis);
  if (
    !length ||
    !(length > 0 &&
    Number.isFinite(length) &&
    V.length(V.cross(axis, front)) > 0)
  )
    return null;
  const direction: Vector = V.normalize(axis);
  return local({
    position: V.addScaled(point, direction, -length / 2),
    rotation: Rotation.aimPlane(up, front, direction, front, 0),
  });
}
