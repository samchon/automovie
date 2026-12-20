import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieJointPose, IAutoMovieRigidTransform as Frame } from "@automovie/interface";

import { handSite } from "../human-goals/handSite";
import type { IRig } from "../performance/retainedRigs";
import type { IHumanAction } from "./IHumanAction";

/** Recruit the hip hinge only when the stationary wrist lies beyond full extension. */
export function prepareReachLean(
  action: IHumanAction,
  rig: IRig,
  placement: Frame,
  entered: readonly IAutoMovieJointPose[],
  fixed?: (id: string, site?: string) => Frame | undefined,
): Extract<IHumanAction.Part, { type: "trunkLean" }> | undefined {
  const arm = action.parts.find((part) => part.type === "reachArm");
  if (!arm || !rig.resolve || !rig.skeleton || action.row.entryBase !== "standing" || action.row.overlay !== null ||
      action.parts.some((part) => part !== arm && part.type !== "entered" && part.type !== "enteredStanding" &&
        part.type !== "standingEntry" && part.type !== "handClose" && part.type !== "cue")) return;
  const { recourse, side, stages, start = "start", back, upright } = arm.props;
  if (recourse?.length !== 1 || recourse[0] !== "lean" || stages.length !== 1 || !back) return;
  const stage = stages[0];
  if (stage?.type !== "goal" || !stage.end || stage.start === start || stage.end === back) return;
  const { target, effector, align, offset } = stage.goal;
  if (effector.type !== "hand" || effector.side !== side || offset || align !== "frame") return;
  const site = rig.sites.get(handSite(side, effector.surface));
  if (!site || site.bone !== `${side}Hand` || effector.surface === "wrist") return;
  const world = target.type === "world" ? target.transform :
    target.type === "site" && target.entity && !target.along ? fixed?.(target.entity, target.site) : undefined;
  if (!world) return;
  const wrist = Rigid.prepareRelative(placement)(Rigid.prepareParent(site.frame)(world)).position;
  const bones = rig.resolve({ skeleton: rig.skeleton.id, root: null, joints: [...entered] });
  const hip = bones[Index.leftUpperLeg]?.worldPosition;
  const shoulder = bones[Index[`${side}UpperArm`]]?.worldPosition;
  const elbow = bones[Index[`${side}LowerArm`]]?.worldPosition;
  const tip = bones[Index[`${side}Hand`]]?.worldPosition;
  if (!hip || !shoulder || !elbow || !tip) return;
  const a = V.distance(shoulder, elbow), b = V.distance(elbow, tip);
  if (V.distance(shoulder, wrist) <= a + b) return;
  // Morrey et al. 1981, J Bone Joint Surg Am 63:872. The near-extension
  // limit of the functional arc is 30 degrees (reach.margin).
  const radius2 = a * a + b * b + 2 * a * b * Math.cos(30 * Q.DEG2RAD);
  // Expand |rot(X, pitch) shoulder - wrist|² = radius² about the
  // same hip line as prepareTrunkPivot. IK-Geo a3a1675, subproblem 4.
  const pivot = { x: 0, y: hip.y, z: hip.z };
  const p = V.subtract(shoulder, pivot), h = V.subtract(wrist, pivot);
  const distance = (V.dot(p, p) + V.dot(h, h) - radius2) / (2 * V.length(h));
  const turns = Rotation.solveCirclePlane(V.normalize(h), p, { x: 1, y: 0, z: 0 }, distance);
  const turn = Math.min(...turns.filter((radians) => radians > 0));
  if (!Number.isFinite(turn)) return;
  const end = upright ?? back;
  return { type: "trunkLean", props: {
    start, end, toward: { type: "heading", azimuth: 0 }, share: "hips", angle: turn / Q.DEG2RAD,
    rise: { start, end: stage.start }, fall: { start: stage.end, end },
  } };
}
