import {
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieResolvedBones, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import { type IRig, rigSite } from "../performance/retainedRigs";
import type { IRollPoint } from "./IRollPoint";
import { rollEnvelope } from "./rollEnvelope";

function contact(bone: string): IRollPoint["part"] {
  switch (bone) {
    case "hips": return "seat";
    case "neck": case "head": case "jaw": case "leftEye": case "rightEye": return "head";
    case "leftFoot": case "leftToes": return "leftFoot";
    case "rightFoot": case "rightToes": return "rightFoot";
    case "leftUpperLeg": case "rightUpperLeg": case "leftLowerLeg": case "rightLowerLeg":
    case "leftUpperArm": case "rightUpperArm": case "leftLowerArm": case "rightLowerArm": return bone;
    case "leftShoulder": case "rightShoulder": return "back";
    default: return bone.startsWith("left") ? "leftHand" : bone.startsWith("right") ? "rightHand" : "back";
  }
}

/**
 * Measure the convex profile that a posed body rolls on.
 *
 * @param normal The upward direction in the body as the roll begins.
 * @param direction The way of a positive turn in the body.
 * @returns `undefined` where the rig has no measured solids for the pose.
 */
export function measureRoll(
  rig: IRig, bones: IAutoMovieResolvedBones, normal: IAutoMovieVector3, direction: IAutoMovieVector3,
): ReturnType<typeof rollEnvelope> | undefined {
  const geometry = rig.geometry ?? rig.segments;
  if (!geometry) return undefined;
  const points: IRollPoint[] = [];
  for (const segment of geometry.segments) {
    const frame: IAutoMovieRigidTransform | undefined = rigSite(rig, bones, segment.bone);
    if (!frame) return undefined;
    const place = Rigid.preparePoint(frame);
    const part: IRollPoint["part"] = contact(segment.bone);
    for (const shape of segment.shapes) {
      const core = Physics.modelSolidCore(shape);
      for (const point of core.points) {
        const p: IAutoMovieVector3 = place(point);
        points.push({ cosine: -V.dot(normal, p), sine: V.dot(direction, p), radius: core.radius, part });
      }
    }
  }
  return rollEnvelope(points);
}
