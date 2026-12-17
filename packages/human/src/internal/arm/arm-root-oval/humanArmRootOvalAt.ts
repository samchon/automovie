import type {
  IAutoMovieHumanArmRootOval,
  IAutoMovieHumanDeltoidCap,
} from "@automovie/interface";

import { humanDeltoidCapAt } from "../deltoid-cap/humanDeltoidCapAt";
import type { IHumanArmRootCut } from "./IHumanArmRootCut";
import { humanArmRootCut } from "./humanArmRootCut";
import { humanArmRootSection } from "./humanArmRootSection";

/**
 * The ellipse at a height.
 *
 * @param input The centre, radius and cap.
 * @param y Height, mm.
 * @param cut The same arm's precomputed drift and ellipse factors.
 * @returns The ellipse, or null where the arm has no root (at and above the shoulder point).
 */
export function humanArmRootOvalAt(
  input: IAutoMovieHumanArmRootOval.IInput,
  y: number,
  cut: IHumanArmRootCut = humanArmRootCut(input.humerus),
): IAutoMovieHumanDeltoidCap.IOval | null {
  const [x, gy, gz]: readonly [number, number, number] = input.glenohumeral;
  if (!Number.isFinite(y))
    throw new RangeError("Arm section height must be finite");
  if (y >= input.cap.to) return null;
  if (y <= gy)
    return humanArmRootSection(
      cut,
      x + (gy - y) * cut.forward,
      gz + (gy - y) * cut.lateral,
      input.radius,
    );
  return humanDeltoidCapAt(
    {
      glenohumeral: input.glenohumeral,
      outline: input.cap,
      humerus: input.humerus,
    },
    y,
    cut,
  );
}
