import { AutoMovieGeometryMath } from "@automovie/geometry";

import { FINEST } from "./FINEST";
import type { IUnitStep } from "./IUnitStep";
import { readTerm } from "./readTerm";

/**
 * Seconds by which the next movement begins before the target, so that it does not use up
 * the way to it.
 *
 * @param step The step of the next movement.
 * @param share The share at which it meets its own target.
 * @param gap Seconds between both targets.
 * @param stated Seconds that are stated.
 * @param ratio Its way over the one before, along that one. Against it, it is below 0.
 */
export function earlyLead(
  step: IUnitStep,
  share: number,
  gap: number,
  stated: number,
  ratio: number,
): number {
  const [met] = readTerm(step, share, "left");
  const fits = (lead: number): boolean =>
    (ratio *
      readTerm(step, (share * lead) / (gap + lead), "left")[0]) / met <=
      MOST_DONE;
  return stated === 0 || fits(stated)
    ? stated
    : AutoMovieGeometryMath.bracketedBisection(
        fits,
        0,
        stated,
        FINEST * gap,
        "lower",
      );
}

/**
 * Most of the way to a target that the next movement may have done when it is met.
 *
 * A choice. At 1 the movement before would vanish, and beyond it the coordinate would go
 * back first. It is a share, so it holds for every size.
 */
const MOST_DONE = 0.5;
