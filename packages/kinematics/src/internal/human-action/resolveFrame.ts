import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionFrameTarget as Target,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";

type Result = IAutoMovieResult<Frame, IAutoMovieCompilerFinding, null>;

function joint(actor: Reader.ISubject, name: Bone): Vector | undefined {
  const local = actor.bones?.[Index[name]];
  if (local) return Rigid.preparePoint(actor.root)(local.worldPosition);
  return actor.frames.find((row) => row.type === "joint" &&
    row.path.length === 1 && row.path[0] === name)?.world.translation;
}

function extended(actor: Reader.ISubject, line: Frame, target: Extract<Target, { type: "extended" }>): Result {
  const { share, side, limb } = target;
  if (!(share > 0 && share <= 1)) return motionFailure("motion.frame", "range", share,
    "a positive limb share at most one", "The requested reach share is invalid.");
  const a = joint(actor, limb === "arm" ? `${side}UpperArm` : `${side}UpperLeg`);
  const b = joint(actor, limb === "arm" ? `${side}LowerArm` : `${side}LowerLeg`);
  const c = joint(actor, limb === "arm" ? `${side}Hand` : `${side}Foot`);
  if (!a || !b || !c) return motionFailure("motion.frame", "reference", actor.id,
    "all three retained limb joints", "A measured reach requires the proximal, middle and distal joint.");
  const radius = share * (V.distance(a, b) + V.distance(b, c));
  // three.js 7817146 src/math/Ray.js:312-335. Project before squaring to
  // avoid subtracting two large squared distances on a nearly axial ray.
  const direction = Q.rotateVector(line.rotation, { x: 0, y: 0, z: 1 });
  const delta = V.subtract(a, line.position);
  const along = V.dot(delta, direction);
  const normal = V.subtract(delta, V.scale(direction, along));
  const half = Math.sqrt(radius * radius - V.dot(normal, normal));
  const distance = along < half ? along + half : along - half;
  if (!(radius > 0 && distance >= 0 && Number.isFinite(distance))) return motionFailure("motion.frame",
    "reach", actor.id, "a forward intersection with the measured limb reach",
    "No point on the forward ray lies at the requested distance.");
  return { success: true, value: {
    position: V.add(line.position, V.scale(direction, distance)), rotation: { ...line.rotation },
  } };
}

export function resolveFrame(
  actor: Reader.ISubject,
  target: Target,
  locate: (id: string, name?: string) => Result,
): Result {
  switch (target.type) {
    case "world":
      return { success: true, value: structuredClone(target.transform) };
    case "root":
      return target.entity && target.entity !== actor.id ? locate(target.entity)
        : { success: true, value: structuredClone(actor.root) };
    case "site":
      if (!target.along) return locate(target.entity ?? actor.id, target.site);
      break;
    case "offset": {
      const base = resolveFrame(actor, target.of, locate);
      if (!base.success) return base;
      return { success: true, value: target.axes === "world" ? {
        position: V.add(base.value.position, target.transform.position),
        rotation: Q.multiply(target.transform.rotation, base.value.rotation),
      } : Rigid.prepareCompose(base.value)(target.transform) };
    }
    case "extended": {
      const line = resolveFrame(actor, target.of, locate);
      return line.success ? extended(actor, line.value, target) : line;
    }
  }
  return motionFailure("motion.frame", "service", target.type, "a supported material frame",
    "The requested frame requires a law that has not been bound.");
}
