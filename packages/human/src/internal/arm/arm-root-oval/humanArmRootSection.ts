import type { IAutoMovieHumanDeltoidCap } from "@automovie/interface";

import type { IHumanArmRootCut } from "./IHumanArmRootCut";

/** Scale one oriented unit cut at its current centre in millimetres. */
export function humanArmRootSection(
  cut: IHumanArmRootCut,
  x: number,
  z: number,
  radius: number,
): IAutoMovieHumanDeltoidCap.IOval {
  const rx: number = radius * cut.breadth;
  const rz: number = radius * cut.stretch;
  if (
    !(radius > 0) ||
    !Number.isFinite(Math.abs(x) + rx) ||
    !Number.isFinite(Math.abs(z) + rz)
  )
    throw new RangeError("An arm section needs a positive radius and finite extrema");
  return {
    x,
    z,
    rx,
    rz,
    skew: radius * cut.skew,
    halfChord: radius * cut.halfChord,
  };
}
