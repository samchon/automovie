import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { JUMP_JOINTS_SHOULDER_PER_ELBOW } from "../../internal/jump/JUMP_JOINTS_SHOULDER_PER_ELBOW";
import { JUMP_JOINTS_TAKEOFF } from "../../internal/jump/JUMP_JOINTS_TAKEOFF";
import { STAND_ELBOW } from "../../compose/locomotion/STAND_ELBOW";
import { prepareHumanShapeBlend } from "../../posture/internal/prepareHumanShapeBlend";

/** Bind the takeoff's forward arm swing from its still displayed entry. */
export function prepareHumanFlightPushArms(
  entry: IAutoMovieMotionHumanPosture["joints"],
  arms: boolean,
): (weight: number) => IAutoMovieMotionHumanPosture["joints"] {
  if (!arms) return (): IAutoMovieMotionHumanPosture["joints"] => entry;
  const target: IAutoMovieMotionHumanPosture["joints"] = { ...entry };
  const shoulder: number = JUMP_JOINTS_TAKEOFF;
  const elbow: number =
    STAND_ELBOW + shoulder / JUMP_JOINTS_SHOULDER_PER_ELBOW;
  for (const side of ["left", "right"] as const) {
    const [, a, b] = entry[`${side}UpperArm`] ?? [0, 0, 0];
    const [, c, d] = entry[`${side}LowerArm`] ?? [0, 0, 0];
    target[`${side}UpperArm`] = [shoulder, a, b];
    target[`${side}LowerArm`] = [elbow, c, d];
  }
  return prepareHumanShapeBlend(entry, target);
}
