import type { IAutoMovieHumanArmRootOval, IAutoMovieHumanTrunkSolve } from "@automovie/interface";
import { AutoMovieHumanShoulderCap } from "../../../generation/AutoMovieHumanShoulderCap";

export function outline(
  input: IAutoMovieHumanArmRootOval.IInput,
  y: number,
): IAutoMovieHumanTrunkSolve.IJet {
  const [, gy, gz]: readonly [number, number, number] = input.glenohumeral;

  if (y >= gy) return input.cap.at(Math.min(y, input.cap.to));
  const tan: number = Math.tan(AutoMovieHumanShoulderCap.ABDUCTION);
  const edge: number = gz + input.radius * AutoMovieHumanShoulderCap.STRETCH;

  return { value: edge + (gy - y) * tan, slope: -tan, curvature: 0 };
}
