import type {
  IAutoMovieHumanArmRootOval,
  IAutoMovieHumanTrunkSolve,
} from "@automovie/interface";

import { HUMAN_SHOULDER_CAP_ABDUCTION } from "../shoulder-cap/HUMAN_SHOULDER_CAP_ABDUCTION";
import { HUMAN_SHOULDER_CAP_STRETCH } from "../shoulder-cap/HUMAN_SHOULDER_CAP_STRETCH";

/**
 * The outline's lateral extreme at a height with its slope and curvature:
 * the arm's outer edge below the centre, the cap's fillet above it.
 *
 * @param input The centre, radius and cap.
 * @param y Height, mm.
 * @returns The extreme's jet.
 */
export function humanArmRootOvalOutline(
  input: IAutoMovieHumanArmRootOval.IInput,
  y: number,
): IAutoMovieHumanTrunkSolve.IJet {
  const [, gy, gz]: readonly [number, number, number] = input.glenohumeral;

  if (y >= gy) return input.cap.at(Math.min(y, input.cap.to));
  const tan: number = Math.tan(HUMAN_SHOULDER_CAP_ABDUCTION);
  const edge: number = gz + input.radius * HUMAN_SHOULDER_CAP_STRETCH;

  return { value: edge + (gy - y) * tan, slope: -tan, curvature: 0 };
}
