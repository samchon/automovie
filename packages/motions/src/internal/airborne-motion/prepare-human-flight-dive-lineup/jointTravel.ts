import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { ANGLES as PREPARE_HUMAN_FLIGHT_DIVE_LINEUP_ANGLES } from "./ANGLES";

/** Sum the joint angle changes between two postures, radians. */
export function jointTravel(
  a: IAutoMovieMotionHumanPosture,
  b: IAutoMovieMotionHumanPosture,
): number {
  const bones: AutoMovieHumanoidBone[] = Object.keys({
    ...a.joints,
    ...b.joints,
  }) as AutoMovieHumanoidBone[];
  let degrees: number = 0;
  for (const bone of bones) {
    const x: readonly [number, number, number] = a.joints[bone] ??
      PREPARE_HUMAN_FLIGHT_DIVE_LINEUP_ANGLES;
    const y: readonly [number, number, number] = b.joints[bone] ??
      PREPARE_HUMAN_FLIGHT_DIVE_LINEUP_ANGLES;
    degrees +=
      Math.abs(x[0] - y[0]) + Math.abs(x[1] - y[1]) + Math.abs(x[2] - y[2]);
  }
  return degrees * Math.PI / 180;
}
