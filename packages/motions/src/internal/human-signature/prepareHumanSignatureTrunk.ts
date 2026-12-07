import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanSignature,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { HumanSignatureJointPointReader } from "./HumanSignatureJointPointReader";
import { prepareHumanSignatureBones } from "./prepareHumanSignatureBones";
import { prepareHumanSignatureJointPoint } from "./prepareHumanSignatureJointPoint";

/**
 * The trunk's inclination: the line from the hip joints' midpoint to the
 * shoulder joints' midpoint against the vertical, in the sagittal plane,
 * degrees, positive forward. These are the landmarks gait and squat studies
 * take for the trunk segment (the greater trochanters and the acromia, or the
 * joint centres under them), and in ideal standing alignment the plumb line
 * passes through both, so a quiet stance reads about 0 (Kendall, McCreary,
 * Provance, Rodgers and Romani 2005, Muscles: Testing and Function, 5th
 * ed.).
 */
export function prepareHumanSignatureTrunk(
  reader: IAutoMovieMotionHumanSignature.IHeading,
): (t: number) => number {
  const bones: (t: number) => IAutoMovieResolvedBones = prepareHumanSignatureBones(
    reader,
  );
  const leftHip: HumanSignatureJointPointReader = prepareHumanSignatureJointPoint(
    "leftUpperLeg",
  );
  const rightHip: HumanSignatureJointPointReader = prepareHumanSignatureJointPoint(
    "rightUpperLeg",
  );
  const leftShoulder: HumanSignatureJointPointReader = prepareHumanSignatureJointPoint(
    "leftUpperArm",
  );
  const rightShoulder: HumanSignatureJointPointReader = prepareHumanSignatureJointPoint(
    "rightUpperArm",
  );
  const f: IAutoMovieVector3 = AutoMovieEngineVector3.fromHeading(reader.yaw);
  return (t: number): number => {
    const posed: IAutoMovieResolvedBones = bones(t);
    const l: IAutoMovieVector3 = leftHip(posed);
    const r: IAutoMovieVector3 = rightHip(posed);
    const sl: IAutoMovieVector3 = leftShoulder(posed);
    const sr: IAutoMovieVector3 = rightShoulder(posed);
    const v: IAutoMovieVector3 = {
      x: (sl.x + sr.x) / 2 - (l.x + r.x) / 2,
      y: (sl.y + sr.y) / 2 - (l.y + r.y) / 2,
      z: (sl.z + sr.z) / 2 - (l.z + r.z) / 2,
    };
    return (Math.atan2(v.x * f.x + v.z * f.z, v.y) * 180) / Math.PI;
  };
}
