import type { IAutoMovieHumanArmRootOval, IAutoMovieHumanDeltoidCap } from "@automovie/interface";
import { AutoMovieHumanDeltoidCap } from "../../../generation/AutoMovieHumanDeltoidCap";
import { AutoMovieHumanShoulderCap } from "../../../generation/AutoMovieHumanShoulderCap";

export function at(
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
      x: x + (gy - y) * AutoMovieHumanShoulderCap.FORWARD,
      z: gz + (gy - y) * Math.tan(AutoMovieHumanShoulderCap.ABDUCTION),
      rx: R,
      rz: R * AutoMovieHumanShoulderCap.STRETCH,
    };

  // Above it the deltoid cap's ellipse reaches the cap's outline from the fixed centre.
  return AutoMovieHumanDeltoidCap.at(
    { glenohumeral: input.glenohumeral, outline: input.cap },
    y,
  );
}
