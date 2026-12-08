import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanPostureHeadingAngles } from "../../body-kinematics/humanPostureHeadingAngles";
import { turnHumanPosture } from "../../body-kinematics/turnHumanPosture";
import { refuse as prepareHumanFlightDiveLineupRefuse } from "./refuse";

/** Refuse limb and digit goals and resolve a shape key's turned root. */
export function direct(posture: IAutoMovieMotionHumanPosture): IAutoMovieMotionHumanPosture {
  if (Object.values(posture.limbs).some((goal) => goal !== undefined) || Object.values(posture.digits ?? {}).some((goal) => goal !== undefined))
    throw prepareHumanFlightDiveLineupRefuse("shape", "goal", "airborne shape keys need direct joint angles");
  if (posture.rotation === undefined) return posture;
  const { position, rotation }: ReturnType<typeof turnHumanPosture> = turnHumanPosture(
    posture,
  );
  const { rotation: _, ...rest } = posture;
  return { ...rest, root: position, ...humanPostureHeadingAngles(rotation) };
}
