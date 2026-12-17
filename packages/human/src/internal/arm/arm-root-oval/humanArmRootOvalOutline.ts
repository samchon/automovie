import type {
  IAutoMovieHumanArmRootOval,
  IAutoMovieHumanTrunkSolve,
} from "@automovie/interface";

import type { IHumanArmRootCut } from "./IHumanArmRootCut";
import { humanArmRootCut } from "./humanArmRootCut";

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

  if (!Number.isFinite(y))
    throw new RangeError("Arm section height must be finite");
  if (y >= gy) return input.cap.at(Math.min(y, input.cap.to));
  const cut: IHumanArmRootCut = humanArmRootCut(input.humerus);
  const value: number = gz +
    (gy -
    y) * cut.lateral +
    input.radius * cut.stretch;
  if (!(input.radius > 0) || !Number.isFinite(value))
    throw new RangeError("The arm needs a positive radius and a finite lateral support");
  return { value, slope: cut.lateral === 0 ? 0 : -cut.lateral, curvature: 0 };
}
