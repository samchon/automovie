import {
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone, IAutoMovieJointPose as Joint,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { supportPosture } from "../human-support/supportPosture";
import { motionFailure } from "../motion/motionFailure";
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

/** Place the next route from the same signed no-slip integral used during playback. */
export function prepareTumbleClock(
  part: Extract<IHumanAction.Part, { type: "tumble" }>, entry?: Frame, rig?: IRig,
) {
  const { axis, turns, slope, on, posture, start, risen } = part.props;
  const refuse = (reason: string) => motionFailure("motion.tumble", "parameter", axis,
    "a grounded transverse turn with a tuck and a standing recovery", reason, ["props"]);
  if (!rig?.resolve || !rig.skeleton || !rig.geometry || !entry)
    return refuse("The rolling body needs a measured standing origin, skeleton and solids.");
  if (axis !== "transverse" || slope || on || !risen || !posture || typeof turns !== "number" ||
      !Number.isSafeInteger(turns) || !turns)
    return refuse("The body must complete whole transverse turns on a level floor.");
  const tuck = supportPosture({ time: start, posture }, new Map(), rig.parents, rig);
  if (!tuck || tuck.yaw || tuck.roll || tuck.pitch)
    return refuse("The tucked joints must resolve in the standing frame.");
  const joints: Joint[] = [];
  for (const bone of Object.keys(tuck.joints) as Bone[]) {
    const [flexion, abduction, twist] = tuck.joints[bone]!;
    joints.push({ bone, flexion, abduction, twist });
  }
  const bones = rig.resolve({ skeleton: rig.skeleton.id, root: null, joints });
  const left = rigSite(rig, bones, "leftFoot"), right = rigSite(rig, bones, "rightFoot");
  if (!left || !right) return refuse("The crouch requires both ankles.");
  const folded = V.scale(V.add(left.position, right.position), 0.5);
  const points: IRollPoint[] = [];
  const sign = Math.sign(turns);
  for (const segment of rig.geometry.segments) {
    const frame = rigSite(rig, bones, segment.bone);
    if (!frame) return refuse("A rolling solid has no posed carrier.");
    const place = Rigid.preparePoint(frame);
    const part = contact(segment.bone);
    for (const shape of segment.shapes) {
      const core = Physics.modelSolidCore(shape);
      for (const point of core.points) {
        const p = place(point);
        points.push({ cosine: -p.y, sine: sign * p.z, radius: core.radius, part });
      }
    }
  }
  const envelope = rollEnvelope(points);
  const distance = turns * envelope.distance;
  if (!Number.isFinite(distance) || !distance)
    return refuse("The rolling envelope must have finite positive perimeter.");
  const forward = Q.rotateVector(entry.rotation, { x: 0, y: 0, z: 1 });
  const exit = { position: V.addScaled(entry.position, forward, distance), rotation: entry.rotation };
  return { success: true as const, value: { entry, exit, joints, folded, turns, envelope } };
}
