import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieCompilerRegistry,
  IAutoMovieJointPose,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { supportPosture } from "../human-support/supportPosture";
import { motionFailure } from "../motion/motionFailure";
import { type IRig, rigSite } from "../performance/retainedRigs";
import type { ITumbleClock } from "./ITumbleClock";
import { measureRoll } from "./measureRoll";

/** Place the next route from the same signed no-slip integral used during playback. */
export function prepareTumbleClock(
  part: Extract<IHumanAction.Part, { type: "tumble" }>, entry?: IAutoMovieRigidTransform, rig?: IRig,
): IAutoMovieResult<ITumbleClock, IAutoMovieCompilerRegistry.IRelative<string>, null> {
  const { axis, turns, slope, on, posture, start, risen } = part.props;
  function refuse(reason: string): IAutoMovieResult<ITumbleClock, IAutoMovieCompilerRegistry.IRelative<string>, null> {
    return motionFailure("motion.tumble", "parameter", axis,
      "a grounded transverse turn with a tuck and a standing recovery", reason, ["props"]);
  }
  if (!rig?.resolve || !rig.skeleton || !(rig.geometry ?? rig.segments) || !entry)
    return refuse("The rolling body needs a measured standing origin, skeleton and solids.");
  if (axis !== "transverse" || slope || on || !risen || !posture || typeof turns !== "number" ||
      !Number.isSafeInteger(turns) || !turns)
    return refuse("The body must complete whole transverse turns on a level floor.");
  const tuck = supportPosture({ time: start, posture }, new Map(), rig.parents, rig);
  if (!tuck || tuck.yaw || tuck.roll || tuck.pitch)
    return refuse("The tucked joints must resolve in the standing frame.");
  const joints: IAutoMovieJointPose[] = [];
  for (const bone of Object.keys(tuck.joints) as Bone[]) {
    const [flexion, abduction, twist] = tuck.joints[bone]!;
    joints.push({ bone, flexion, abduction, twist });
  }
  const bones = rig.resolve({ skeleton: rig.skeleton.id, root: null, joints });
  const left: IAutoMovieRigidTransform | undefined = rigSite(rig, bones, "leftFoot");
  const right: IAutoMovieRigidTransform | undefined = rigSite(rig, bones, "rightFoot");
  if (!left || !right) return refuse("The crouch requires both ankles.");
  const folded: IAutoMovieVector3 = V.scale(V.add(left.position, right.position), 0.5);
  const envelope = measureRoll(rig, bones, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: Math.sign(turns) });
  if (!envelope) return refuse("A rolling solid has no posed carrier.");
  if (!(envelope.distance > 0)) return refuse("The rolling envelope must have a positive perimeter.");
  const forward: IAutoMovieVector3 = Q.rotateVector(entry.rotation, { x: 0, y: 0, z: 1 });
  const exit: IAutoMovieRigidTransform = {
    position: V.addScaled(entry.position, forward, turns * envelope.distance), rotation: entry.rotation };
  return { success: true, value: { entry, exit, joints, folded, turns, envelope } };
}
