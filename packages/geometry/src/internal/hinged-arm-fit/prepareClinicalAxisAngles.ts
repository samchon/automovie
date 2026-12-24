import type { IAutoMovieAxisFrame } from "@automovie/interface";

import { AutoMovieGeometryJointRomOperations } from "../../operations/AutoMovieGeometryJointRomOperations";
import type { IClinicalAxis } from "./prepare-clinical-axis/IClinicalAxis";

const prepareToClinicalAngle = AutoMovieGeometryJointRomOperations.prepareToClinicalAngle;
const prepareToRigAngle = AutoMovieGeometryJointRomOperations.prepareToRigAngle;

/**
 * The conversions of one clinical axis between its rig and clinical angles,
 * with its clinical zero and half turn.
 */
export function prepareClinicalAxisAngles(
  frame: IAutoMovieAxisFrame | undefined,
): Pick<IClinicalAxis, "clinical" | "rig" | "zero" | "half"> {
  const convert: (rig: number | null) => number | null =
    prepareToClinicalAngle(frame);
  const clinical = (angle: number): number => convert(angle)!;
  return {
    clinical,
    rig: prepareToRigAngle(frame),
    zero: clinical(0),
    half: clinical(180),
  };
}
