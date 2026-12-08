import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanPostureHeadingAngles } from "../../body-kinematics/humanPostureHeadingAngles";
import { turnHumanPosture } from "../../body-kinematics/turnHumanPosture";

/** Fold a fixed turn into the direct shape before a world translation. */
export function fixedShape(key: IAutoMovieMotionHumanPosture): IAutoMovieMotionHumanPosture {
  const posture: IAutoMovieMotionHumanPosture = structuredClone(key);
  if (posture.rotation !== undefined) {
    const placed: ReturnType<typeof turnHumanPosture> = turnHumanPosture(
      posture,
    );
    Object.assign(posture, humanPostureHeadingAngles(placed.rotation));
    posture.root = placed.position;
    delete posture.rotation;
  }
  return posture;
}
