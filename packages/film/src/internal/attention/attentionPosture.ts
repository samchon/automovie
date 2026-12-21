import type { IAutoMoviePerformanceReader, IAutoMovieVector3 } from "@automovie/interface";

import type { IAttentionPose } from "./IAttentionPose";

const TRUNK_UPRIGHT_COS: number = Math.cos((12 * Math.PI) / 180);
const KNEE_STRAIGHT_COS: number = Math.cos((15 * Math.PI) / 180);
const ARM_DOWN_COS: number = Math.cos((22 * Math.PI) / 180);
const ELBOW_STRAIGHT_COS: number = Math.cos((22 * Math.PI) / 180);

function norm3(x: number, y: number, z: number): number {
  const sq: number = x * x + y * y + z * z;
  return sq >= 1e-300 && sq <= 1e300 ? Math.sqrt(sq) : Math.hypot(x, y, z);
}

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
  const ul: number = norm3(ux, uy, uz);
  const vl: number = norm3(vx, vy, vz);
  if (ul <= 1e-6 || vl <= 1e-6) return -1;
  return (ux * vx + uy * vy + uz * vz) / (ul * vl);
}

// Preserve the editorial limits from the acting-rhythm monitor (613b6b9219).
// Missing joint observations are distinct from a measured different pose.
export function attentionPosture(
  subject: IAutoMoviePerformanceReader.ISubject,
): IAttentionPose | null | undefined {
  let hips: IAutoMovieVector3 | undefined;
  let center: IAutoMovieVector3 | undefined;
  let upperChest: IAutoMovieVector3 | undefined;
  let lShoulder: IAutoMovieVector3 | undefined;
  let lElbow: IAutoMovieVector3 | undefined;
  let lHand: IAutoMovieVector3 | undefined;
  let rShoulder: IAutoMovieVector3 | undefined;
  let rElbow: IAutoMovieVector3 | undefined;
  let rHand: IAutoMovieVector3 | undefined;
  let lHip: IAutoMovieVector3 | undefined;
  let lKnee: IAutoMovieVector3 | undefined;
  let lFoot: IAutoMovieVector3 | undefined;
  let rHip: IAutoMovieVector3 | undefined;
  let rKnee: IAutoMovieVector3 | undefined;
  let rFoot: IAutoMovieVector3 | undefined;
  const frames = subject.frames;
  for (let i: number = 0; i < frames.length; ++i) {
    const frame = frames[i]!;
    if (frame.type !== "joint" || frame.path.length !== 1) continue;
    const t: IAutoMovieVector3 = frame.world.translation;
    switch (frame.path[0]) {
      case "hips":
        hips = t;
        break;
      case "chest":
        center = t;
        break;
      case "upperChest":
        upperChest = t;
        break;
      case "leftUpperArm":
        lShoulder = t;
        break;
      case "leftLowerArm":
        lElbow = t;
        break;
      case "leftHand":
        lHand = t;
        break;
      case "rightUpperArm":
        rShoulder = t;
        break;
      case "rightLowerArm":
        rElbow = t;
        break;
      case "rightHand":
        rHand = t;
        break;
      case "leftUpperLeg":
        lHip = t;
        break;
      case "leftLowerLeg":
        lKnee = t;
        break;
      case "leftFoot":
        lFoot = t;
        break;
      case "rightUpperLeg":
        rHip = t;
        break;
      case "rightLowerLeg":
        rKnee = t;
        break;
      case "rightFoot":
        rFoot = t;
        break;
      default:
        break;
    }
  }
  const chest: IAutoMovieVector3 | undefined = upperChest ?? center;
  if (
    hips === undefined || chest === undefined || center === undefined ||
    lShoulder === undefined || lElbow === undefined || lHand === undefined ||
    rShoulder === undefined || rElbow === undefined || rHand === undefined ||
    lHip === undefined || lKnee === undefined || lFoot === undefined ||
    rHip === undefined || rKnee === undefined || rFoot === undefined
  )
    return undefined;

  const trunkLen: number = norm3(
    chest.x - hips.x,
    chest.y - hips.y,
    chest.z - hips.z,
  );
  if (trunkLen <= 1e-4 || (chest.y - hips.y) / trunkLen < TRUNK_UPRIGHT_COS)
    return null;

  const lLegLen: number = norm3(
    lHip.x - lFoot.x,
    lHip.y - lFoot.y,
    lHip.z - lFoot.z,
  );
  const rLegLen: number = norm3(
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

  const lUpperLen: number = norm3(
    lElbow.x - lShoulder.x,
    lElbow.y - lShoulder.y,
    lElbow.z - lShoulder.z,
  );
  const rUpperLen: number = norm3(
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
}
