import type {
  IAutoMovieHumanArmRootOval,
  IAutoMovieHumanDeltoidCap,
} from "@automovie/interface";

import { humanDeltoidCapAt } from "../deltoid-cap/humanDeltoidCapAt";
import { HUMAN_SHOULDER_CAP_ABDUCTION } from "../shoulder-cap/HUMAN_SHOULDER_CAP_ABDUCTION";
import { HUMAN_SHOULDER_CAP_FORWARD } from "../shoulder-cap/HUMAN_SHOULDER_CAP_FORWARD";
import { HUMAN_SHOULDER_CAP_STRETCH } from "../shoulder-cap/HUMAN_SHOULDER_CAP_STRETCH";

/**
 * The ellipse at a height.
 *
 * @param input The centre, radius and cap.
 * @param y Height, mm.
 * @returns The ellipse, or null where the arm has no root (at and above the shoulder point).
 */
export function humanArmRootOvalAt(
  input: IAutoMovieHumanArmRootOval.IInput,
  y: number,
): IAutoMovieHumanDeltoidCap.IOval | null {
  const [x, gy, gz]: readonly [number, number, number] = input.glenohumeral;
  const R: number = input.radius;
  if (y >= input.cap.to) return null;

  // Below the centre the centre line runs outward with the abduction and
  // forward with the humerus' forward drift, the arm's own bone.
  if (y <= gy)
    return {
      x: x + (gy - y) * HUMAN_SHOULDER_CAP_FORWARD,
      z: gz + (gy - y) * Math.tan(HUMAN_SHOULDER_CAP_ABDUCTION),
      rx: R,
      rz: R * HUMAN_SHOULDER_CAP_STRETCH,
    };

  // Above it the deltoid cap's ellipse reaches the cap's outline from the fixed centre.
  return humanDeltoidCapAt(
    { glenohumeral: input.glenohumeral, outline: input.cap },
    y,
  );
}
