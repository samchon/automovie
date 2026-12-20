import type { IAutoMoviePerformanceReader, IAutoMovieVector3 } from "@automovie/interface";

import type { IAttentionPose } from "./IAttentionPose";

// Preserve the editorial limits from the acting-rhythm monitor (613b6b9219).
// Missing joint observations are distinct from a measured different pose.
export function attentionPosture(
  subject: IAutoMoviePerformanceReader.ISubject,
): IAttentionPose | null | undefined {
  const TRUNK_UPRIGHT_COS: number = Math.cos((12 * Math.PI) / 180);
  const KNEE_STRAIGHT_COS: number = Math.cos((15 * Math.PI) / 180);
  const ARM_DOWN_COS: number = Math.cos((22 * Math.PI) / 180);
  const ELBOW_STRAIGHT_COS: number = Math.cos((22 * Math.PI) / 180);
  const joints: Map<string, IAutoMovieVector3> = new Map();
  for (const frame of subject.frames) {
    if (frame.type !== "joint" || frame.path.length !== 1) continue;
    const point: IAutoMovieVector3 = frame.world.translation;
    if (Number.isFinite(point.x) && Number.isFinite(point.y) && Number.isFinite(point.z))
      joints.set(frame.path[0], point);
  }
  const hips = joints.get("hips");
  const center = joints.get("chest");
  const chest =
    joints.get("upperChest") ??
    center;
  const lShoulder = joints.get("leftUpperArm");
  const lElbow = joints.get("leftLowerArm");
  const lHand = joints.get("leftHand");
  const rShoulder = joints.get("rightUpperArm");
  const rElbow = joints.get("rightLowerArm");
  const rHand = joints.get("rightHand");
  const lHip = joints.get("leftUpperLeg");
  const lKnee = joints.get("leftLowerLeg");
  const lFoot = joints.get("leftFoot");
  const rHip = joints.get("rightUpperLeg");
  const rKnee = joints.get("rightLowerLeg");
  const rFoot = joints.get("rightFoot");
  if (
    hips === undefined || chest === undefined || center === undefined ||
    lShoulder === undefined || lElbow === undefined || lHand === undefined ||
    rShoulder === undefined || rElbow === undefined || rHand === undefined ||
    lHip === undefined || lKnee === undefined || lFoot === undefined ||
    rHip === undefined || rKnee === undefined || rFoot === undefined
  )
    return undefined;

  const trunkLen: number = Math.hypot(
    chest.x - hips.x,
    chest.y - hips.y,
    chest.z - hips.z,
  );
  if (trunkLen <= 1e-4 || (chest.y - hips.y) / trunkLen < TRUNK_UPRIGHT_COS)
    return null;

  const lLegLen: number = Math.hypot(
    lHip.x - lFoot.x,
    lHip.y - lFoot.y,
    lHip.z - lFoot.z,
  );
  const rLegLen: number = Math.hypot(
    rHip.x - rFoot.x,
    rHip.y - rFoot.y,
    rHip.z - rFoot.z,
  );
  if (
    lLegLen <= 1e-4 || rLegLen <= 1e-4 ||
    hips.y - lFoot.y < 0.5 * lLegLen || hips.y - rFoot.y < 0.5 * rLegLen ||
    unitCos(lHip, lKnee, lFoot) < KNEE_STRAIGHT_COS ||
    unitCos(rHip, rKnee, rFoot) < KNEE_STRAIGHT_COS
  )
    return null;

  const lUpperLen: number = Math.hypot(
    lElbow.x - lShoulder.x,
    lElbow.y - lShoulder.y,
    lElbow.z - lShoulder.z,
  );
  const rUpperLen: number = Math.hypot(
    rElbow.x - rShoulder.x,
    rElbow.y - rShoulder.y,
    rElbow.z - rShoulder.z,
  );
  if (
    lUpperLen <= 1e-4 || rUpperLen <= 1e-4 ||
    (lElbow.y - lShoulder.y) / lUpperLen > -ARM_DOWN_COS ||
    (rElbow.y - rShoulder.y) / rUpperLen > -ARM_DOWN_COS ||
    unitCos(lShoulder, lElbow, lHand) < ELBOW_STRAIGHT_COS ||
    unitCos(rShoulder, rElbow, rHand) < ELBOW_STRAIGHT_COS ||
    lHand.y > hips.y + 0.12 ||
    rHand.y > hips.y + 0.12
  )
    return null;


  return { point: chest, chest: center, leftHand: lHand, rightHand: rHand };

  function unitCos(
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    c: IAutoMovieVector3,
  ): number {
    const ux: number = b.x - a.x;
    const uy: number = b.y - a.y;
    const uz: number = b.z - a.z;
    const vx: number = c.x - b.x;
    const vy: number = c.y - b.y;
    const vz: number = c.z - b.z;
    const ul: number = Math.hypot(ux, uy, uz);
    const vl: number = Math.hypot(vx, vy, vz);
    if (ul <= 1e-6 || vl <= 1e-6) return -1;
    return (ux * vx + uy * vy + uz * vz) / (ul * vl);
  }
}
