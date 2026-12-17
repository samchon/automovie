import type { IAutoMovieHumanDeltoidCap } from "@automovie/interface";

import type { IHumanArmRootCut } from "../arm-root-oval/IHumanArmRootCut";
import { humanArmRootCut } from "../arm-root-oval/humanArmRootCut";
import { humanArmRootSection } from "../arm-root-oval/humanArmRootSection";

/**
 * The cap's ellipse at a height above the glenohumeral centre.
 *
 * @param input The centre and the outline.
 * @param y Height, mm.
 * @param cut The same arm's precomputed drift and ellipse factors.
 * @returns The ellipse until its lateral radius vanishes or the shoulder point is reached.
 */
export function humanDeltoidCapAt(
  input: IAutoMovieHumanDeltoidCap.IInput,
  y: number,
  cut: IHumanArmRootCut = humanArmRootCut(input.humerus),
): IAutoMovieHumanDeltoidCap.IOval | null {
  const [x, gy, gz] = input.glenohumeral;
  if (!Number.isFinite(y) || y < gy || !(input.outline.to > gy))
    throw new RangeError("The cap needs a height at or above the humeral centre");
  if (y >= input.outline.to) return null;

  // Derived: quintic Hermite basis for the initial slope. Continue the
  // humeral axis with zero curvature, returning its offset and first two
  // derivatives to zero at the shoulder. The outline owns lateral support.
  const t: number = (y - gy) / (input.outline.to - gy);
  const u: number = 1 - t;
  const descent: number = (gy - y) * u * u * u * (1 + 3 * t);
  const z: number = gz + descent * cut.lateral;
  const rz: number = input.outline.at(y).value - z;
  if (rz <= 0) return null;
  return humanArmRootSection(
    cut,
    x + descent * cut.forward,
    z,
    rz / cut.stretch,
  );
}
