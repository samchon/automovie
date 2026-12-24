import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as R,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieEntity,
  IAutoMovieQuaternion,
  IAutoMovieMotionMovementLeggedPose as Pose,
} from "@automovie/interface";

import { prepareLeggedTrack } from "./prepareLeggedTrack";

// Use the declared carpus and tarsus, which fold in opposite directions.
// A kneel pivots about the planted hips until the carpus touches. When
// reclining, the lowest moving landmark carries the body through the roll.
export function prepareLeggedFold(
  rig: IAutoMovieEntity.IPrepared,
  rest: IAutoMovieEntity.IPosed,
  { keys, table }: Pick<Pose, "keys" | "table">,
) {
  const kneel = keys.some((key) => key.posture === "kneel");
  const lie = keys.some((key) =>
    ["lie", "lieLeft", "lieRight", "supine"].includes(key.posture),
  );
  if (!kneel && !lie) return undefined;
  if ((kneel &&
    lie) || keys.some((key) => key.pitch || key.shift || key.planted || key.heading ||
      !["stand", "kneel", "lie", "lieLeft", "lieRight", "supine"].includes(key.posture)))
    throw new RangeError("A folded posture requires its own support pattern.");
  const bones = new Map(rig.entity.rig.bones.map((bone) => [bone.bone, bone]));
  const hips = [];
  const knees = [];
  const released = new Set<string>();
  const folds: { id: string; bend: number; rotate: (
    angle: number,
  ) => IAutoMovieQuaternion
  }[] = [];
  const handles = new Set<string>();
  for (const { effector, pair } of table.limbs) {
    const limb = rig.entity.effectors.find((row) => row.id === effector);
    if (!limb?.swingFold)
      throw new RangeError("Missing fold joint for " + effector + ".");
    const { link, direction } = limb.swingFold;
    const proximal = limb.chain[0]!;
    const stretched = keys.some((key) =>
      key.reaches?.some((reach) => reach.effector === effector),
    );
    if (pair === "hind") hips.push(rest.links[proximal]!.position);
    else if (!stretched) knees.push(rest.links[link]!.position);
    if ((kneel && pair === "hind") || stretched) continue;
    released.add(effector);
    for (const name of limb.chain) handles.add(name);
    const joint = bones.get(link)!.joint;
    if (
      joint.type !== "spherical" ||
      joint.limit.type !== "clinical" ||
      !joint.limit.constraint.flexion
    )
      throw new RangeError("A fold requires clinical limits at " + link + ".");
    const limits = joint.limit.constraint.flexion;
    const bend = direction > 0 ? limits.max : limits.min;
    if (!(bend * direction >
      0))
      throw new RangeError("No allowed fold at " + link + ".");
    folds.push({
      id: link,
      bend,
      rotate: Q.prepareAxisAngle(joint.axes.flexion),
    });
  }
  if (!hips.length || !knees.length)
    throw new RangeError("Missing hip or knee support.");
  const hip = V.scale(
    hips.reduce((a, b) => V.add(a, b)),
    1 / hips.length,
  );
  const arm = V.subtract(
    V.scale(
      knees.reduce((a, b) => V.add(a, b)),
      1 / knees.length,
    ),
    hip,
  );
  const pitch = kneel
    ? (Math.asin(hip.y / Math.hypot(arm.y, arm.z)) + Math.atan2(arm.y, arm.z)) * R.RAD2DEG
    : 0;
  if (!Number.isFinite(pitch) || pitch < 0 || pitch > 90)
    throw new RangeError("Carpus cannot reach the plane.");
  const track = prepareLeggedTrack(
    keys,
    keys.map(({ posture }) => ({
      x: posture === "kneel" ? pitch : 0,
      y: posture === "stand" ? 0 : 1,
      z: posture === "lieLeft"
        ? -90
        : posture === "lieRight"
          ? 90
          : posture === "supine"
            ? 180
            : 0,
    })),
  );
  const euler = Q.prepareFromEuler();
  const pivot = kneel ? hip : V.scale(V.add(hip, V.add(arm, hip)), 0.5);
  const bodies = rig.entity.bodies.filter(({ shapes }) => shapes.length);
  const read = rig.links!([
    ...new Set([...handles, ...bodies.map(({ link }) => link)]),
  ]);
  return { released, at(i: number, u: number) {
    const { x, y, z } = track(i, u);
    const rotation = euler({ x, y: 0, z, order: "XYZ" });
    const position = V.subtract(pivot, Q.rotateVector(rotation, pivot));
    const links: Record<string, IAutoMovieQuaternion> = Object.create(null);
    for (const { id, bend, rotate } of folds) links[id] = rotate(bend * y);
    const root = { position, rotation };
    const frames = read({ root, links, travels: {} });
    let lowest = Infinity;
    for (const name of handles)
      lowest = Math.min(lowest, frames[name]!.position.y);
    for (const limb of rig.entity.effectors) {
      if (
        !released.has(limb.id) && limb.kind !== "pelvis" && limb.kind !== "mouth"
      )
        continue;
      const frame = frames[limb.link];
      const point = frame ? V.add(frame.position, Q.rotateVector(frame.rotation, limb.contact.position))
        : V.add(position, Q.rotateVector(rotation, rest.effectors[limb.id]!.position));
      lowest = Math.min(lowest, point.y);
    }
    if (lie) {
      for (const { link, shapes } of bodies) {
        const frame = frames[link]!;
        // Dot the shape's support function with world down in local axes.
        const down = Q.rotateVector(Q.inverse(frame.rotation), { x: 0, y: -1, z: 0 });
        for (const shape of shapes) {
          const direction = Q.rotateVector(Q.inverse(shape.transform.rotation), down);
          const support = shape.kind === "sphere" ? shape.radius
            : shape.kind === "capsule" ? shape.radius + shape.halfLength * Math.abs(direction.y)
            : shape.kind === "box" ? Math.abs(direction.x) * shape.halfExtents.x +
              Math.abs(direction.y) * shape.halfExtents.y + Math.abs(direction.z) * shape.halfExtents.z
            : shape.points.reduce((max, point) => Math.max(max, V.dot(direction, point)), -Infinity);
          lowest = Math.min(lowest, frame.position.y - V.dot(down, shape.transform.position) - support);
        }
      }
      position.y -= lowest;
    }
    return { root, links };
  } };
}
