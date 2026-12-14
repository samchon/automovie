import type { IAutoMovieQuaternion } from "@automovie/interface";

import { multiply, prepareAxisAngle } from "../../rotation/quaternion";
import type { IAimedHingedSwivelResult } from "./IAimedHingedSwivelResult";
import type { IHingedArmSwivelPoseResult } from "./IHingedArmSwivelPoseResult";

export function poseHingedSwivelBranch({
  lower,
  line,
  aim,
}: IAimedHingedSwivelResult): (swivel: number) => IHingedArmSwivelPoseResult {
  const swivelRotation: (angleDeg: number) => IAutoMovieQuaternion =
    prepareAxisAngle(line);
  return (swivel: number): IHingedArmSwivelPoseResult => ({
    upper: multiply(aim, swivelRotation(swivel)),
    lower,
  });
}
