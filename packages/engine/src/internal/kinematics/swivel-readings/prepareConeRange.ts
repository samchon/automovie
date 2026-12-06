import { prepareLowestSinusoid } from "../../swivel-arcs/prepareLowestSinusoid";
import { scaledSinusoid } from "../../swivel-arcs/scaledSinusoid";
import type { IConeRange } from "./IConeRange";
import type { ISwivelReadingCone } from "./ISwivelReadingCone";

/**
 * Prepare a swing cone's cosine ranges over swivels `low` to `high` degrees.
 *
 * Null where the middle cosine may vanish, which leaves the outer cosine
 * unbounded.
 */
export function prepareConeRange(
  cone: ISwivelReadingCone,
): (low: number, high: number) => IConeRange | null {
  const sLeast: (low: number, high: number) => number =
    prepareLowestSinusoid(cone.middle);
  const sMost: (low: number, high: number) => number =
    prepareLowestSinusoid(
      scaledSinusoid(cone.middle, -1),
    );
  const xLeast: (low: number, high: number) => number =
    prepareLowestSinusoid(cone.outer);
  const xMost: (low: number, high: number) => number =
    prepareLowestSinusoid(
      scaledSinusoid(cone.outer, -1),
    );
  return (low: number, high: number): IConeRange | null => {
    const sLow: number = sLeast(low, high);
    const sHigh: number = -sMost(low, high);
    const squared: number =
      sLow <= 0 && sHigh >= 0 ? 0 : Math.min(sLow * sLow, sHigh * sHigh);
    const rhoHigh: number = Math.sqrt(Math.max(0, 1 - squared));
    const rhoLow: number = Math.sqrt(
      Math.max(0, 1 - Math.max(sLow * sLow, sHigh * sHigh)),
    );
    if (rhoLow <= 1e-9) return null;
    return {
      rhoLow,
      rhoHigh,
      xLow: xLeast(low, high),
      xHigh: -xMost(low, high),
    };
  };
}
