import {
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedBones,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { rigSite, type IRig } from "../performance/retainedRigs";
import type { IRollPoint } from "./IRollPoint";
import { rollEnvelope } from "./rollEnvelope";

export function measureRoll(
  rig: IRig, bones: IAutoMovieResolvedBones, normal: Vector, direction: Vector,
) {
  const geometry = rig.geometry ?? rig.segments;
  if (!geometry) return undefined;
  const points: IRollPoint[] = [];
  for (const segment of geometry.segments) {
    const frame = rigSite(rig, bones, segment.bone);
    if (!frame) return undefined;
    const place = Rigid.preparePoint(frame);
    const part = contact(segment.bone);
    for (const shape of segment.shapes) {
      const core = Physics.modelSolidCore(shape);
      for (const point of core.points) {
        const p = place(point);
        points.push({
          cosine: -V.dot(normal, p),
          sine: V.dot(direction, p),
          radius: core.radius,
          part,
        });
      }
    }
  }
  return rollEnvelope(points);
}

function contact(bone: string): IRollPoint["part"] {
  switch (bone) {
    case "hips":
      return "seat";
    case "neck":
    case "head":
    case "jaw":
    case "leftEye":
    case "rightEye":
      return "head";
    case "leftFoot":
    case "leftToes":
      return "leftFoot";
    case "rightFoot":
    case "rightToes":
      return "rightFoot";
    case "leftUpperLeg":
    case "rightUpperLeg":
    case "leftLowerLeg":
    case "rightLowerLeg":
    case "leftUpperArm":
    case "rightUpperArm":
    case "leftLowerArm":
    case "rightLowerArm":
      return bone;
    case "leftShoulder":
    case "rightShoulder":
      return "back";
    default:
      return bone.startsWith("left")
        ? "leftHand"
        : bone.startsWith("right")
          ? "rightHand"
          : "back";
  }
}
