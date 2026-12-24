import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieJointPose as Joint,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { supportPosture } from "../human-support/supportPosture";
import { motionFailure } from "../motion/motionFailure";
import { rigSite, type IRig } from "../performance/retainedRigs";
import { measureRoll } from "./measureRoll";

/** Place the next route from the same signed no-slip integral used during playback. */
export function prepareTumbleClock(
  part: Extract<IHumanAction.Part, { type: "tumble" }>, entry?: Frame, rig?: IRig,
) {
  const { axis, turns, slope, on, posture, start, risen } = part.props;
  const refuse = (reason: string) => motionFailure(
    "motion.tumble",
    "parameter",
    axis,
    "a grounded transverse turn with a tuck and a standing recovery",
    reason,
    ["props"],
  );
  if (!rig?.resolve || !rig.skeleton || !rig.geometry || !entry)
    return refuse("The rolling body needs a measured standing origin, skeleton and solids.");
  if (axis !== "transverse" || slope || on || !risen || !posture || typeof turns !== "number" ||
      !Number.isSafeInteger(turns) || !turns)
    return refuse("The body must complete whole transverse turns on a level floor.");
  const tuck = supportPosture(
    { time: start, posture },
    new Map(),
    rig.parents,
    rig,
  );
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
  const envelope = measureRoll(
    rig,
    bones,
    { x: 0, y: 1, z: 0 },
    { x: 0, y: 0, z: Math.sign(turns) },
  );
  if (!envelope) return refuse("A rolling solid has no posed carrier.");
  const distance = turns * envelope.distance;
  if (!Number.isFinite(distance) || !distance)
    return refuse("The rolling envelope must have finite positive perimeter.");
  const forward = Q.rotateVector(entry.rotation, { x: 0, y: 0, z: 1 });
  const exit = {
    position: V.addScaled(entry.position, forward, distance),
    rotation: entry.rotation,
  };
  return {
    success: true as const,
    value: { entry, exit, joints, folded, turns, envelope },
  };
}
