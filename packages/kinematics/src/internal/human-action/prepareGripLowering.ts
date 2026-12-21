import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom as Rom } from "@automovie/human";
import type { AutoMovieHumanoidBone as Bone, IAutoMovieJointPose, IAutoMovieRigidTransform as Frame } from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";
import type { IHumanAction } from "./IHumanAction";

/** Lower the shoulder on a planted base before a low take, then rise with the lifted prop. */
export function prepareGripLowering(
  action: IHumanAction, rig: IRig, root: Frame, joints: readonly IAutoMovieJointPose[],
  frozen: (id: string, site: string, time: number) => Frame | undefined,
): Extract<IHumanAction.Part, { type: "trunkCrouch" }> | undefined {
  const grip = action.parts.find((p) => p.type === "gripOn");
  if (!grip || action.row.entryBase !== "standing" || action.row.overlay !== null ||
      action.parts.some((p) => p !== grip && p.type !== "entered" && p.type !== "cue") ||
      !rig.human || !rig.skeleton || !rig.resolve) return;
  const { side, take, stages, target, recourse, time, start = "start" } = grip.props;
  if (!take || stages?.length !== 2 || target.type !== "site" || !target.entity ||
      (recourse && recourse[0] !== "lower")) return;
  const site = frozen(target.entity, target.site, action.row.entry);
  const socket = rig.sites.get(side === "left" ? "gripLeft" : "gripRight");
  if (!site || !socket) return;
  const point = Rigid.prepareRelative(root)(site).position;
  const bones = rig.resolve({ skeleton: rig.skeleton.id, root: null, joints: [...joints] });
  const at = (bone: Bone) => bones[Index[bone]]?.worldPosition;
  const hip = at("leftUpperLeg"), shin = at("leftLowerLeg"), foot = at("leftFoot");
  const spine = at("spine"), chest = at("chest"), shoulder = at(`${side}UpperArm`);
  const elbow = at(`${side}LowerArm`), wrist = at(`${side}Hand`);
  if (!hip || !shin || !foot || !spine || !chest || !shoulder || !elbow || !wrist || point.y >= hip.y) return;
  const a = V.distance(shoulder, elbow), b = V.distance(elbow, wrist), hand = V.length(socket.frame.position);
  if (V.distance(shoulder, point) <= a + b + hand) return;
  // Use the same functional elbow margin as prepareReachLean. The grip
  // solver still has to satisfy the full oriented wrist frame.
  const radius = Math.sqrt(a * a + b * b + 2 * a * b * Math.cos(30 * Q.DEG2RAD)) + hand;
  const thigh = hip.y - shin.y, calf = shin.y - foot.y;
  function maximum(bone: Bone) {
    const item = rig.skeleton!.bones.find((b) => b.bone === bone);
    return (item?.constraint ?? Rom[bone])?.flexion?.max ?? NaN;
  }
  const ankle = Math.min(maximum("leftFoot"), maximum("rightFoot")) * Q.DEG2RAD;
  const flex = Math.min(maximum("leftUpperLeg"), maximum("rightUpperLeg")) * Q.DEG2RAD;
  const bend = Math.min(90, maximum("leftLowerLeg"), maximum("rightLowerLeg")) * Q.DEG2RAD;
  if (!(thigh > 0 && calf > 0 && flex > bend && ankle > 0 && bend > 0)) return;
  const links = [V.subtract(spine, hip), V.subtract(chest, spine), V.subtract(shoulder, chest)];
  // Fold the knee to a right angle as the hip reaches its flexion limit.
  // Use the two-link triangle in prepareTrunkPivot and the 64:28:8
  // lumbopelvic rhythm in prepareTrunk. Only sagittal coordinates change.
  function project(u: number) {
    const knee = u * bend;
    const s = Math.min(ankle, Math.atan2(thigh * Math.sin(knee), calf + thigh * Math.cos(knee)));
    const t = knee - s;
    const depth = thigh * (1 - Math.cos(t)) + calf * (1 - Math.cos(s));
    const pitch = (u * flex - t) / 0.64;
    let y = hip!.y - depth, z = hip!.z + calf * Math.sin(s) - thigh * Math.sin(t);
    for (const [i, factor] of [0.64, 0.92, 1].entries()) {
      const cos = Math.cos(pitch * factor), sin = Math.sin(pitch * factor), link = links[i]!;
      y += link.y * cos - link.z * sin;
      z += link.y * sin + link.z * cos;
    }
    return { depth, pitch: pitch / Q.DEG2RAD, distance: Math.hypot(shoulder!.x - point.x, y - point.y, z - point.z) };
  }
  let low = 0, high = 1, best = project(high);
  if (best.distance > a + b + hand) return;
  while (best.distance <= radius && (high - low) * flex > Film.FILM_REFINEMENT_ANGLE * Q.DEG2RAD) {
    const mid = (low + high) / 2, trial = project(mid);
    if (trial.distance > radius) low = mid;
    else { best = trial; high = mid; }
  }
  const end = stages[1]!.start;
  return { type: "trunkCrouch", props: {
    start, end, depth: best.depth, pitch: best.pitch, rise: { start, end: time }, fall: { start: stages[0]!.start, end },
  } };
}
